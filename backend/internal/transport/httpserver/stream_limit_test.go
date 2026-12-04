package httpserver

import (
	"bufio"
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/ictsc/ictsc-regalia/backend/internal/service"
	"github.com/ictsc/ictsc-regalia/backend/internal/session"
)

type limitedFixture struct {
	*contractFixture
	server  *httptest.Server
	streams *Handler
}

func newLimitedFixture(t *testing.T, limits StreamLimits) *limitedFixture {
	return newShutdownFixture(t, limits, nil)
}

// newShutdownFixture is newLimitedFixture whose streams end when done closes.
func newShutdownFixture(t *testing.T, limits StreamLimits, done <-chan struct{}) *limitedFixture {
	t.Helper()
	fixture := newContractFixture(t)
	handler, streams, err := newHandler(fixture.service, Options{
		SecureCookies: true, AllowedOrigins: []string{testOrigin}, SStateCallbackToken: testSStateToken,
		StreamLimits: limits, StreamsDone: done,
	})
	if err != nil {
		t.Fatal(err)
	}
	fixture.handler = handler
	server := httptest.NewServer(handler)
	t.Cleanup(server.Close)
	return &limitedFixture{contractFixture: fixture, server: server, streams: streams}
}

// waitForOpenStreams waits until the instance holds want streams.
func (f *limitedFixture) waitForOpenStreams(t *testing.T, want int) {
	t.Helper()
	deadline := time.Now().Add(2 * time.Second)
	for f.streams.openStreams() != want {
		if time.Now().After(deadline) {
			t.Fatalf("open streams = %d, want %d", f.streams.openStreams(), want)
		}
		time.Sleep(5 * time.Millisecond)
	}
}

// openStream opens path and, when it is admitted, reads its first event. The
// returned cancel ends the stream from the client side.
func (f *limitedFixture) openStream(t *testing.T, path string, cookie *http.Cookie) (*http.Response, context.CancelFunc) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, f.server.URL+path, nil)
	if err != nil {
		t.Fatal(err)
	}
	request.AddCookie(cookie)
	response, err := f.server.Client().Do(request)
	if err != nil {
		cancel()
		t.Fatal(err)
	}
	t.Cleanup(func() { cancel(); _ = response.Body.Close() })
	if response.StatusCode == http.StatusOK {
		reader := bufio.NewReader(response.Body)
		if line, err := reader.ReadString('\n'); err != nil || !strings.HasPrefix(line, "event: ") {
			t.Fatalf("%s: first line %q, %v", path, line, err)
		}
	}
	return response, cancel
}

func (f *limitedFixture) mustOpen(t *testing.T, path string, cookie *http.Cookie) context.CancelFunc {
	t.Helper()
	response, cancel := f.openStream(t, path, cookie)
	if response.StatusCode != http.StatusOK {
		body, _ := io.ReadAll(response.Body)
		t.Fatalf("%s: status %d, body %s", path, response.StatusCode, body)
	}
	return cancel
}

func (f *limitedFixture) mustRefuse(t *testing.T, path string, cookie *http.Cookie, status int, code string) {
	t.Helper()
	response, _ := f.openStream(t, path, cookie)
	if response.StatusCode != status {
		t.Fatalf("%s: status %d, want %d", path, response.StatusCode, status)
	}
	if got := response.Header.Get("Retry-After"); got != "10" {
		t.Errorf("%s: Retry-After %q, want 10", path, got)
	}
	body, _ := io.ReadAll(response.Body)
	if !strings.Contains(string(body), `"code":"`+code+`"`) {
		t.Errorf("%s: problem body %s, want code %s", path, body, code)
	}
}

// eventuallyOpen retries until path is admitted, for slots given back by a
// stream that is still winding down.
func (f *limitedFixture) eventuallyOpen(t *testing.T, path string, cookie *http.Cookie) {
	t.Helper()
	deadline := time.Now().Add(3 * time.Second)
	for {
		response, cancel := f.openStream(t, path, cookie)
		if response.StatusCode == http.StatusOK {
			cancel()
			return
		}
		cancel()
		if time.Now().After(deadline) {
			t.Fatalf("%s: still refused with %d", path, response.StatusCode)
		}
		time.Sleep(10 * time.Millisecond)
	}
}

const (
	answersPath     = "/api/v1/contestant/answers/stream"
	deploymentsPath = "/api/v1/contestant/problems/P1/deployments/stream"
)

func TestStreamLimitAdmitsUpToTheLimitThenRefusesWith429(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 6, PerAdmin: 10})
	contestant := fixture.seedContestant(t)
	fixture.seedActiveContent(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	// Another browser of the same account shares the limit.
	otherBrowser := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)

	// Answers and deployments count together: three problem tabs, each with
	// an answers and a deployments stream, make 6.
	first := fixture.mustOpen(t, answersPath, cookie)
	fixture.mustOpen(t, deploymentsPath, cookie)
	fixture.mustOpen(t, answersPath, otherBrowser)
	fixture.mustOpen(t, deploymentsPath, otherBrowser)
	fixture.mustOpen(t, answersPath, cookie)
	fixture.mustOpen(t, deploymentsPath, cookie)

	fixture.mustRefuse(t, answersPath, cookie, http.StatusTooManyRequests, "stream_limit_exceeded")
	fixture.mustRefuse(t, deploymentsPath, otherBrowser, http.StatusTooManyRequests, "stream_limit_exceeded")

	// Refusing never closes an open stream, and closing one gives its slot
	// back.
	first()
	fixture.eventuallyOpen(t, deploymentsPath, cookie)
}

func TestStreamLimitIsPerAccount(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1})
	contestant := fixture.seedContestant(t)
	invitation := core.Invitation{Code: "invite-bob", TeamCode: contestant.TeamCode, CreatedAt: testNow.Add(-time.Hour), ExpiresAt: testNow.Add(time.Hour)}
	if _, err := fixture.store.CreateInvitation(context.Background(), invitation); err != nil {
		t.Fatal(err)
	}
	teammate, err := fixture.store.ConsumeInvitation(context.Background(), invitation.Code, testNow, core.Contestant{
		Name: "bob", DisplayName: "Bob", DiscordID: "discord-2",
	})
	if err != nil {
		t.Fatal(err)
	}
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	other := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: teammate.Name}, service.ContestantTTL)
	fixture.mustOpen(t, answersPath, cookie)
	fixture.mustRefuse(t, answersPath, cookie, http.StatusTooManyRequests, "stream_limit_exceeded")
	// A teammate has a limit of their own.
	fixture.mustOpen(t, answersPath, other)
}

func TestStreamLimitCountsImpersonationAgainstTheAdmin(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1, PerAdmin: 2})
	contestant := fixture.seedContestant(t)
	own := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	admin := fixture.createSession(t, session.Data{Kind: session.KindAdmin, AdminName: "admin", Discord: core.DiscordIdentity{ID: "admin-1"}}, service.AdminTTL)
	sameName := fixture.createSession(t, session.Data{Kind: session.KindAdmin, AdminName: "admin", Discord: core.DiscordIdentity{ID: "admin-2"}}, service.AdminTTL)
	impersonation := fixture.createSession(t, session.Data{
		Kind: session.KindContestant, ContestantName: contestant.Name, ImpersonatedBy: "admin", ImpersonatorDiscordID: "admin-1",
	}, service.AdminTTL)

	// The contestant's own stream uses the contestant's limit of one.
	fixture.mustOpen(t, answersPath, own)
	// The admin's own stream and the impersonation share the admin's two.
	fixture.mustOpen(t, "/api/v1/admin/answers/stream", admin)
	fixture.mustOpen(t, answersPath, impersonation)
	fixture.mustRefuse(t, "/api/v1/admin/deployments/stream", admin, http.StatusTooManyRequests, "stream_limit_exceeded")
	fixture.mustRefuse(t, answersPath, impersonation, http.StatusTooManyRequests, "stream_limit_exceeded")
	// Admins are told apart by Discord ID, not display name.
	fixture.mustOpen(t, "/api/v1/admin/answers/stream", sameName)
}

// Migration period only: impersonation sessions issued before the Discord ID
// was recorded carry only the admin's display name, so for the 8 hours they
// live (AdminTTL) they count in a bucket of their own, apart from that
// admin's Discord ID.
func TestStreamLimitMigrationPeriodCountsLegacyImpersonationSeparately(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1, PerAdmin: 2})
	contestant := fixture.seedContestant(t)
	admin := fixture.createSession(t, session.Data{Kind: session.KindAdmin, AdminName: "admin", Discord: core.DiscordIdentity{ID: "admin-1"}}, service.AdminTTL)
	legacy := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name, ImpersonatedBy: "admin"}, service.AdminTTL)
	fixture.mustOpen(t, "/api/v1/admin/answers/stream", admin)
	fixture.mustOpen(t, "/api/v1/admin/answers/stream", admin)
	fixture.mustOpen(t, answersPath, legacy)
	fixture.mustOpen(t, answersPath, legacy)
	fixture.mustRefuse(t, answersPath, legacy, http.StatusTooManyRequests, "stream_limit_exceeded")
}

func TestStreamLimitPerInstanceRefusesWith503(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 5, PerAdmin: 10, PerInstance: 2})
	contestant := fixture.seedContestant(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	admin := fixture.createSession(t, session.Data{Kind: session.KindAdmin, AdminName: "admin", Discord: core.DiscordIdentity{ID: "admin-1"}}, service.AdminTTL)
	fixture.mustOpen(t, answersPath, cookie)
	closeAdmin := fixture.mustOpen(t, "/api/v1/admin/answers/stream", admin)
	fixture.mustRefuse(t, "/api/v1/admin/deployments/stream", admin, http.StatusServiceUnavailable, "stream_capacity_exceeded")
	// A refused stream took no account slot: once the instance has room,
	// the admin's full allowance is still there.
	closeAdmin()
	fixture.eventuallyOpen(t, "/api/v1/admin/deployments/stream", admin)
}

type failingDeploymentsStore struct{ core.Store }

func (failingDeploymentsStore) ListDeployments(context.Context, core.DeploymentFilter) ([]core.Deployment, error) {
	return nil, errors.New("database is down")
}

func TestStreamLimitReleasesSlotWhenSnapshotFails(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1, PerInstance: 1})
	contestant := fixture.seedContestant(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	healthy := fixture.service.Store
	fixture.service.Store = failingDeploymentsStore{healthy}
	for range 3 {
		response, _ := fixture.openStream(t, deploymentsPath, cookie)
		if response.StatusCode != http.StatusInternalServerError {
			t.Fatalf("status = %d, want 500", response.StatusCode)
		}
	}
	fixture.service.Store = healthy
	// Under limits of one, this succeeds only if every failed attempt gave
	// its slots back.
	fixture.mustOpen(t, answersPath, cookie)
}

// stallAfter lets the first allowed writes through, then blocks every write
// like a client that stopped reading, until the write deadline passes.
type stallAfter struct {
	header  http.Header
	mu      sync.Mutex
	allowed int
	stalled chan struct{}
	stall   sync.Once
	expire  chan struct{}
	timer   *time.Timer
}

func newStallAfter(allowed int) *stallAfter {
	return &stallAfter{header: http.Header{}, allowed: allowed, stalled: make(chan struct{}), expire: make(chan struct{})}
}

func (w *stallAfter) Header() http.Header { return w.header }
func (w *stallAfter) WriteHeader(int)     {}
func (w *stallAfter) Flush()              {}
func (w *stallAfter) Write(p []byte) (int, error) {
	w.mu.Lock()
	if w.allowed > 0 {
		w.allowed--
		w.mu.Unlock()
		return len(p), nil
	}
	w.mu.Unlock()
	w.stall.Do(func() { close(w.stalled) })
	<-w.expire
	return 0, os.ErrDeadlineExceeded
}
func (w *stallAfter) SetWriteDeadline(at time.Time) error {
	w.mu.Lock()
	defer w.mu.Unlock()
	if w.timer != nil {
		w.timer.Stop()
		w.timer = nil
	}
	if at.IsZero() {
		return nil
	}
	expire := w.expire
	fire := func() {
		select {
		case <-expire:
		default:
			close(expire)
		}
	}
	if wait := time.Until(at); wait > 0 {
		w.timer = time.AfterFunc(wait, fire)
	} else {
		fire()
	}
	return nil
}

func TestStreamLimitReleasesSlotWhenKeepaliveCannotBeWritten(t *testing.T) {
	previousTimeout, previousKeepalive := sseWriteTimeout, sseKeepaliveInterval
	sseWriteTimeout, sseKeepaliveInterval = 100*time.Millisecond, 20*time.Millisecond
	t.Cleanup(func() { sseWriteTimeout, sseKeepaliveInterval = previousTimeout, previousKeepalive })
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1})
	contestant := fixture.seedContestant(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)

	// The client reads the ready event and then nothing: the keepalives
	// after it block.
	writer := newStallAfter(1)
	request := httptest.NewRequest(http.MethodGet, answersPath, nil)
	request.AddCookie(cookie)
	served := make(chan struct{})
	go func() {
		fixture.handler.ServeHTTP(writer, request)
		close(served)
	}()
	<-writer.stalled
	fixture.mustRefuse(t, answersPath, cookie, http.StatusTooManyRequests, "stream_limit_exceeded")
	select {
	case <-served:
	case <-time.After(2 * time.Second):
		t.Fatal("a stream whose keepalive cannot be written was not ended")
	}
	fixture.eventuallyOpen(t, answersPath, cookie)
}

// A client that goes away must give its slot back at once, not at the next
// keepalive, or reloading a page at the limit would be refused.
func TestStreamLimitReleasesSlotPromptlyWhenClientDisconnects(t *testing.T) {
	if sseKeepaliveInterval < 15*time.Second {
		t.Fatalf("keepalive interval %v: this test needs the production interval", sseKeepaliveInterval)
	}
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1})
	contestant := fixture.seedContestant(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)

	closeStream := fixture.mustOpen(t, answersPath, cookie)
	fixture.mustRefuse(t, answersPath, cookie, http.StatusTooManyRequests, "stream_limit_exceeded")
	closed := time.Now()
	closeStream()
	fixture.eventuallyOpen(t, answersPath, cookie)
	if elapsed := time.Since(closed); elapsed > time.Second {
		t.Fatalf("slot came back after %v, want well under the %v keepalive", elapsed, sseKeepaliveInterval)
	} else {
		t.Logf("slot came back after %v", elapsed)
	}
}
