package httpserver

import (
	"bufio"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/ictsc/ictsc-regalia/backend/internal/service"
	"github.com/ictsc/ictsc-regalia/backend/internal/session"
)

// manualBus hands each subscription to the test, which can end it.
type manualBus struct {
	subscriptions chan *manualSubscription
	panicking     atomic.Bool
}

func newManualBus() *manualBus {
	return &manualBus{subscriptions: make(chan *manualSubscription, 16)}
}

func (b *manualBus) Publish(context.Context, []byte) error { return nil }
func (b *manualBus) Subscribe(context.Context) (service.Subscription, error) {
	if b.panicking.Load() {
		panic("event bus exploded")
	}
	subscription := &manualSubscription{messages: make(chan []byte)}
	b.subscriptions <- subscription
	return subscription, nil
}

type manualSubscription struct {
	messages chan []byte
	once     sync.Once
}

func (s *manualSubscription) Messages() <-chan []byte { return s.messages }
func (s *manualSubscription) Close() error {
	s.once.Do(func() { close(s.messages) })
	return nil
}

// openStreams reports how many streams this instance holds.
func (h *Handler) openStreams() int {
	h.streams.mu.Lock()
	defer h.streams.mu.Unlock()
	return h.streams.total
}

type panickingDeploymentsStore struct{ core.Store }

func (panickingDeploymentsStore) ListDeployments(context.Context, core.DeploymentFilter) ([]core.Deployment, error) {
	panic("database driver exploded")
}

func TestStreamLimitReleasesSlotWhenSubscribingPanics(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1, PerInstance: 1})
	contestant := fixture.seedContestant(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	bus := newManualBus()
	fixture.service.AnswerEvents = bus
	bus.panicking.Store(true)
	for range 3 {
		response, _ := fixture.openStream(t, answersPath, cookie)
		if response.StatusCode != http.StatusInternalServerError {
			t.Fatalf("status = %d, want 500", response.StatusCode)
		}
	}
	bus.panicking.Store(false)
	fixture.mustOpen(t, answersPath, cookie)
}

func TestStreamLimitReleasesSlotWhenSnapshotPanics(t *testing.T) {
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1, PerInstance: 1})
	contestant := fixture.seedContestant(t)
	fixture.seedActiveContent(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	healthy := fixture.service.Store
	fixture.service.Store = panickingDeploymentsStore{healthy}
	for range 3 {
		response, _ := fixture.openStream(t, deploymentsPath, cookie)
		if response.StatusCode != http.StatusInternalServerError {
			t.Fatalf("status = %d, want 500", response.StatusCode)
		}
	}
	fixture.service.Store = healthy
	fixture.mustOpen(t, deploymentsPath, cookie)
}

// A stream whose subscription ends while the client is not taking the last
// write keeps its slot until that write is done with: the response, not the
// producer, decides when the stream is over.
func TestStreamLimitHoldsSlotUntilTheLastWriteEnds(t *testing.T) {
	previous := sseWriteTimeout
	sseWriteTimeout = 300 * time.Millisecond
	t.Cleanup(func() { sseWriteTimeout = previous })
	fixture := newLimitedFixture(t, StreamLimits{PerContestant: 1})
	contestant := fixture.seedContestant(t)
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	bus := newManualBus()
	fixture.service.AnswerEvents = bus

	writer := newStallAfter(0)
	request := httptest.NewRequest(http.MethodGet, answersPath, nil)
	request.AddCookie(cookie)
	served := make(chan struct{})
	go func() {
		fixture.handler.ServeHTTP(writer, request)
		close(served)
	}()
	subscription := <-bus.subscriptions
	// The response is stuck writing the ready event when the subscription
	// ends, as on a Redis reconnect; the producer then has nothing left to do.
	<-writer.stalled
	_ = subscription.Close()
	time.Sleep(50 * time.Millisecond)
	fixture.mustRefuse(t, answersPath, cookie, http.StatusTooManyRequests, "stream_limit_exceeded")
	select {
	case <-served:
	case <-time.After(2 * time.Second):
		t.Fatal("the stalled last write was never given up")
	}
	fixture.waitForOpenStreams(t, 0)
	fixture.eventuallyOpen(t, answersPath, cookie)
}

// blockingDeploymentsStore makes ListDeployments wait, like a database that
// stopped answering, for as long as its context lives.
type blockingDeploymentsStore struct {
	core.Store
	block   atomic.Bool
	entered chan struct{}
}

func (s *blockingDeploymentsStore) ListDeployments(ctx context.Context, filter core.DeploymentFilter) ([]core.Deployment, error) {
	if !s.block.Load() {
		return s.Store.ListDeployments(ctx, filter)
	}
	s.entered <- struct{}{}
	<-ctx.Done()
	return nil, ctx.Err()
}

func TestShutdownEndsStreamsWaitingOnTheDatabase(t *testing.T) {
	for _, tc := range []struct {
		name  string
		event bool // block on the query for a live event, not the snapshot
	}{
		{"snapshot", false},
		{"event", true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			done := make(chan struct{})
			fixture := newShutdownFixture(t, StreamLimits{PerContestant: 1}, done)
			contestant := fixture.seedContestant(t)
			fixture.seedActiveContent(t)
			cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
			store := &blockingDeploymentsStore{Store: fixture.service.Store, entered: make(chan struct{}, 4)}
			fixture.service.Store = store
			store.block.Store(!tc.event)

			request, err := http.NewRequestWithContext(t.Context(), http.MethodGet, fixture.server.URL+deploymentsPath, nil)
			if err != nil {
				t.Fatal(err)
			}
			request.AddCookie(cookie)
			ended := make(chan struct{})
			go func() {
				defer close(ended)
				response, err := fixture.server.Client().Do(request)
				if err != nil {
					return
				}
				defer response.Body.Close()
				reader := bufio.NewReader(response.Body)
				for {
					line, err := reader.ReadString('\n')
					if err != nil {
						return
					}
					if line == "event: snapshot\n" && tc.event {
						store.block.Store(true)
						payload, _ := json.Marshal(core.Deployment{RequestID: "99999999-9999-4999-8999-999999999999", TeamCode: contestant.TeamCode, ProblemCode: "P1"})
						if err := fixture.service.Events.Publish(context.Background(), payload); err != nil {
							t.Error(err)
						}
					}
				}
			}()
			select {
			case <-store.entered:
			case <-time.After(3 * time.Second):
				t.Fatal("the stream never queried the database")
			}
			if got := fixture.streams.openStreams(); got != 1 {
				t.Fatalf("open streams while waiting on the database = %d, want 1", got)
			}
			close(done)
			select {
			case <-ended:
			case <-time.After(2 * time.Second):
				t.Fatal("shutdown did not end a stream waiting on the database")
			}
			fixture.waitForOpenStreams(t, 0)
		})
	}
}
