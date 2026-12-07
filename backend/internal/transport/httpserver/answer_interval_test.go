package httpserver

import (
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

func TestAnswerIntervalFollowsCompetitionMode(t *testing.T) {
	tests := []struct {
		name       string
		secondary  bool
		configured time.Duration
		want       time.Duration
	}{
		{name: "final keeps twenty minutes", configured: time.Minute, want: core.AnswerInterval},
		{name: "secondary qualifier uses configured interval", secondary: true, configured: time.Minute, want: time.Minute},
		{name: "secondary qualifier allows no interval", secondary: true, configured: 0, want: 0},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			fixture := newContractFixture(t)
			fixture.service.Config.SecondaryQualifierMode = test.secondary
			fixture.service.Config.SecondaryQualifierAnswerInterval = test.configured
			now := testNow
			fixture.service.Now = func() time.Time { return now }
			contestant := fixture.seedContestant(t)
			fixture.seedActiveContent(t)
			cookie := fixture.createSession(t, session.Data{Kind: session.KindContestant, ContestantName: contestant.Name}, service.ContestantTTL)
			submit := func(body string) *httptest.ResponseRecorder {
				t.Helper()
				request := httptest.NewRequest(http.MethodPost, "/api/v1/contestant/problems/P1/answers", strings.NewReader(body))
				request.Header.Set("Content-Type", "application/json")
				request.Header.Set("Origin", testOrigin)
				request.AddCookie(cookie)
				recorder := httptest.NewRecorder()
				fixture.handler.ServeHTTP(recorder, request)
				return recorder
			}

			if got := fixture.service.AnswerInterval(); got != test.want {
				t.Fatalf("AnswerInterval() = %v, want %v", got, test.want)
			}
			if first := submit(`{"body":"first answer"}`); first.Code != http.StatusCreated {
				t.Fatalf("first status = %d, want 201; body = %s", first.Code, first.Body.String())
			}

			var answers api.AnswersResponse
			if err := json.Unmarshal(fixture.request(t, http.MethodGet, "/api/v1/contestant/problems/P1/answers", "", cookie).Body.Bytes(), &answers); err != nil {
				t.Fatal(err)
			}
			if got, want := answers.SubmitIntervalSeconds, int(test.want/time.Second); got != want {
				t.Errorf("submit_interval_seconds = %d, want %d", got, want)
			}
			var problems api.ProblemsResponse
			if err := json.Unmarshal(fixture.request(t, http.MethodGet, "/api/v1/contestant/problems", "", cookie).Body.Bytes(), &problems); err != nil {
				t.Fatal(err)
			}
			if len(problems.Problems) != 1 || problems.Problems[0].NextSubmittableAt == nil || !problems.Problems[0].NextSubmittableAt.Equal(testNow.Add(test.want)) {
				t.Fatalf("next_submittable_at = %#v, want %v", problems.Problems, testNow.Add(test.want))
			}

			if test.want == 0 {
				if second := submit(`{"body":"second answer"}`); second.Code != http.StatusCreated {
					t.Fatalf("second status = %d, want 201; body = %s", second.Code, second.Body.String())
				}
				return
			}
			now = testNow.Add(test.want - time.Second)
			second := submit(`{"body":"second answer"}`)
			assertProblem(t, second, http.StatusTooManyRequests, "answer_rate_limited")
			if got := second.Header().Get("Retry-After"); got != "1" {
				t.Errorf("Retry-After = %q, want 1", got)
			}
			now = testNow.Add(test.want)
			if third := submit(`{"body":"third answer"}`); third.Code != http.StatusCreated {
				t.Fatalf("submit after %v: status = %d; body = %s", test.want, third.Code, third.Body.String())
			}
			if got := len(mustListAnswers(t, fixture, contestant.TeamCode)); got != 2 {
				t.Errorf("stored answers = %d, want 2", got)
			}
		})
	}
}

func mustListAnswers(t *testing.T, fixture *contractFixture, team int64) []core.Answer {
	t.Helper()
	answers, err := fixture.store.ListAnswers(t.Context(), core.AnswerFilter{TeamCode: &team})
	if err != nil {
		t.Fatal(err)
	}
	return answers
}
