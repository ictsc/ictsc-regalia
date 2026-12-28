package httpserver

import (
	"context"
	"encoding/json"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/ictsc/ictsc-regalia/backend/internal/service"
	"github.com/ictsc/ictsc-regalia/backend/internal/session"
)

// countingStore counts ListDeployments calls so a test can tell which bus
// events made a stream read the database.
type countingStore struct {
	core.Store
	listDeployments atomic.Int64
}

func (s *countingStore) ListDeployments(ctx context.Context, filter core.DeploymentFilter) ([]core.Deployment, error) {
	s.listDeployments.Add(1)
	return s.Store.ListDeployments(ctx, filter)
}

func TestDeploymentSSESkipsDatabaseForEventsOutsideItsScope(t *testing.T) {
	fixture := newContractFixture(t)
	contestant := fixture.seedContestant(t)
	fixture.seedActiveContent(t)
	counting := &countingStore{Store: fixture.service.Store}
	fixture.service.Store = counting
	deployment, err := fixture.store.CreateDeployment(context.Background(), core.Deployment{
		RequestID: "44444444-4444-4444-8444-444444444444", TeamCode: contestant.TeamCode, ProblemCode: "P1",
		ContentCommit: testContentCommit, RequestedAt: testNow, LatestStatus: core.DeploymentQueued,
		Events: []core.DeploymentEvent{{EventID: "55555555-5555-4555-8555-555555555555", OccurredAt: testNow, Status: core.DeploymentQueued}},
	})
	if err != nil {
		t.Fatal(err)
	}
	cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
	adminCookie := fixture.createSession(t, session.Data{Kind: session.KindAdmin, AdminName: "admin", Discord: core.DiscordIdentity{ID: "admin-1"}}, service.AdminTTL)
	server := httptest.NewServer(fixture.handler)
	defer server.Close()
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	nextContestant := openSSE(t, ctx, server, "/api/v1/contestant/problems/P1/deployments/stream", cookie)
	nextAdmin := openSSE(t, ctx, server, "/api/v1/admin/deployments/stream?team_code=99", adminCookie)
	if event := nextContestant(); event.name != "snapshot" {
		t.Fatalf("contestant first event = %q", event.name)
	}
	if event := nextAdmin(); event.name != "snapshot" {
		t.Fatalf("admin first event = %q", event.name)
	}
	afterSnapshots := counting.listDeployments.Load()

	publish := func(value core.Deployment) {
		t.Helper()
		payload, _ := json.Marshal(value)
		if err := fixture.service.Events.Publish(context.Background(), payload); err != nil {
			t.Fatal(err)
		}
	}
	// Another team's and another problem's events must not reach the
	// database from either stream.
	publish(core.Deployment{RequestID: "66666666-6666-4666-8666-666666666666", TeamCode: contestant.TeamCode + 1, ProblemCode: "P1"})
	publish(core.Deployment{RequestID: "77777777-7777-4777-8777-777777777777", TeamCode: contestant.TeamCode, ProblemCode: "P2"})

	updated, _, err := fixture.store.AppendDeploymentEvent(context.Background(), deployment.RequestID, core.DeploymentEvent{
		EventID: "88888888-8888-4888-8888-888888888888", OccurredAt: testNow.Add(time.Second), Status: core.DeploymentDeploying,
	}, false)
	if err != nil {
		t.Fatal(err)
	}
	publish(updated)
	if event := nextContestant(); event.name != "deployment" {
		t.Fatalf("contestant live event = %q", event.name)
	}
	// Events are handled in order, so by now the stream has processed the
	// two out-of-scope events. The admin stream filters team 99, which none
	// of them match, so it never queries either.
	if got := counting.listDeployments.Load() - afterSnapshots; got != 1 {
		t.Fatalf("ListDeployments calls after snapshots = %d, want 1 (only the in-scope event)", got)
	}
}
