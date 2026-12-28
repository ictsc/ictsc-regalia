package httpserver

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/ictsc/ictsc-regalia/backend/internal/service"
	"github.com/ictsc/ictsc-regalia/backend/internal/session"
	api "github.com/ictsc/ictsc-regalia/backend/internal/transport/api"
)

const refreshedContentCommit = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"

// scheduleContent serves every commit with the same schedule.yaml, as when
// only a problem statement is fixed during the contest.
type scheduleContent struct {
	sections []core.Section
}

func (scheduleContent) VerifyActionsToken(context.Context, string) (service.ActionsClaims, error) {
	panic("admin refresh must not verify a GitHub Actions token")
}

func (c scheduleContent) Fetch(_ context.Context, repository, ref, commit string) (core.ContentSnapshot, error) {
	return scheduleSnapshot(commit, c.sections), nil
}

func (scheduleContent) IsAncestor(context.Context, string, string, string) (bool, error) {
	return true, nil
}

func scheduleSnapshot(commit string, sections []core.Section) core.ContentSnapshot {
	zero := int32(0)
	return core.ContentSnapshot{
		CommitSHA: commit, Repository: "ictsc/example-content", Ref: "refs/heads/main", FetchedAt: testNow,
		Manifest: core.Manifest{
			Version:  1,
			Sections: append([]core.Section(nil), sections...),
			Problems: []core.Problem{{
				Code: "P1", Title: "Problem One", MaxScore: 100, Category: "network", SectionSlug: sections[0].Slug,
				Type: "DESCRIPTIVE", Body: "body " + commit, Redeploy: core.RedeployRule{Type: core.RedeployPercentage, Threshold: &zero, Percentage: &zero},
			}},
		},
	}
}

func TestContentRefreshKeepsDevContestPhase(t *testing.T) {
	fixture := newContractFixture(t)
	fixture.service.Config.DevTools = true
	fixture.service.Config.SecondaryQualifierMode = true
	fixture.service.Config.ContentRepository = "ictsc/example-content"
	fixture.service.Config.ContentRef = "refs/heads/main"
	// schedule.yaml: 2026-12-12 13:00-18:00 JST, months after testNow.
	schedule := []core.Section{{
		Slug: "pr2", ProblemIDs: []string{"P1"},
		Beginning: time.Date(2026, 12, 12, 4, 0, 0, 0, time.UTC), Ending: time.Date(2026, 12, 12, 9, 0, 0, 0, time.UTC),
	}}
	fixture.service.Content = scheduleContent{sections: schedule}
	if _, err := fixture.store.ActivateContent(context.Background(), scheduleSnapshot(testContentCommit, schedule), ""); err != nil {
		t.Fatal(err)
	}
	admin := fixture.createSession(t, session.Data{Kind: session.KindAdmin, AdminName: "Judge"}, service.AdminTTL)
	send := func(method, target, body string) *httptest.ResponseRecorder {
		t.Helper()
		request := httptest.NewRequest(method, target, strings.NewReader(body))
		if body != "" {
			request.Header.Set("Content-Type", "application/json")
		}
		request.Header.Set("Origin", testOrigin)
		request.AddCookie(admin)
		response := httptest.NewRecorder()
		fixture.handler.ServeHTTP(response, request)
		if response.Code != http.StatusOK {
			t.Fatalf("%s %s: %d %s", method, target, response.Code, response.Body.String())
		}
		return response
	}
	phase := func(response *httptest.ResponseRecorder) api.DevContestPhase {
		t.Helper()
		var body api.DevContestPhaseResponse
		if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
			t.Fatal(err)
		}
		return body.ContestPhase
	}

	switched := phase(send(http.MethodPut, "/api/v1/admin/dev/contest-phase", `{"phase":"DURING"}`))
	if switched.Phase != api.DURING || !switched.Shifted {
		t.Fatalf("after switching: %#v", switched)
	}

	send(http.MethodPost, "/api/v1/admin/content/actions/refresh", `{"commit":"`+refreshedContentCommit+`"}`)
	refreshed := phase(send(http.MethodGet, "/api/v1/admin/dev/contest-phase", ""))
	if refreshed.Phase != api.DURING || !refreshed.Shifted {
		t.Fatalf("content refresh changed the switched phase: %#v", refreshed)
	}
	if !refreshed.Sections[0].Beginning.Equal(switched.Sections[0].Beginning) || !refreshed.Sections[0].Ending.Equal(switched.Sections[0].Ending) {
		t.Fatalf("content refresh moved the switched schedule: %#v, want %#v", refreshed.Sections, switched.Sections)
	}
	if active, err := fixture.store.ActiveContent(context.Background()); err != nil || active.CommitSHA != refreshedContentCommit {
		t.Fatalf("active commit = %q, err = %v", active.CommitSHA, err)
	}

	reset := phase(send(http.MethodDelete, "/api/v1/admin/dev/contest-phase", ""))
	if reset.Phase != api.BEFORE || reset.Shifted || !reset.Sections[0].Beginning.Equal(schedule[0].Beginning) || !reset.Sections[0].Ending.Equal(schedule[0].Ending) {
		t.Fatalf("reset did not restore schedule.yaml: %#v", reset)
	}
	send(http.MethodPost, "/api/v1/admin/content/actions/refresh", `{"commit":"cccccccccccccccccccccccccccccccccccccccc"}`)
	if after := phase(send(http.MethodGet, "/api/v1/admin/dev/contest-phase", "")); after.Phase != api.BEFORE || after.Shifted {
		t.Fatalf("refresh after reset: %#v", after)
	}
}

// In production nothing shifts the schedule: a refresh during the contest
// keeps it running as long as schedule.yaml keeps the same dates.
func TestContentRefreshDuringScheduledContestKeepsItRunning(t *testing.T) {
	fixture := newContractFixture(t)
	fixture.service.Config.SecondaryQualifierMode = true
	fixture.service.Config.ContentRepository = "ictsc/example-content"
	fixture.service.Config.ContentRef = "refs/heads/main"
	schedule := []core.Section{{Slug: "pr2", ProblemIDs: []string{"P1"}, Beginning: testNow.Add(-time.Hour), Ending: testNow.Add(4 * time.Hour)}}
	fixture.service.Content = scheduleContent{sections: schedule}
	if _, err := fixture.store.ActivateContent(context.Background(), scheduleSnapshot(testContentCommit, schedule), ""); err != nil {
		t.Fatal(err)
	}
	admin := fixture.createSession(t, session.Data{Kind: session.KindAdmin, AdminName: "Judge"}, service.AdminTTL)
	request := httptest.NewRequest(http.MethodPost, "/api/v1/admin/content/actions/refresh", strings.NewReader(`{"commit":"`+refreshedContentCommit+`"}`))
	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("Origin", testOrigin)
	request.AddCookie(admin)
	response := httptest.NewRecorder()
	fixture.handler.ServeHTTP(response, request)
	if response.Code != http.StatusOK {
		t.Fatalf("refresh: %d %s", response.Code, response.Body.String())
	}
	state, err := fixture.service.ContestPhase(context.Background())
	if err != nil || state.Phase != core.ContestPhaseDuring || state.Shifted {
		t.Fatalf("phase after refresh = %#v, err = %v", state, err)
	}
}
