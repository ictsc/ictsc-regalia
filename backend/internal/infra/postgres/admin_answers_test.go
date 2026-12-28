package postgres

import (
	"context"
	"reflect"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type detailQueryCounter struct{ count atomic.Int64 }

func (c *detailQueryCounter) TraceQueryStart(ctx context.Context, _ *pgx.Conn, _ pgx.TraceQueryStartData) context.Context {
	c.count.Add(1)
	return ctx
}
func (*detailQueryCounter) TraceQueryEnd(context.Context, *pgx.Conn, pgx.TraceQueryEndData) {}

func TestLoadAdminAnswerDetails(t *testing.T) {
	if testing.Short() {
		t.Skip("requires PostgreSQL")
	}
	f := newPostgresFixture(t)
	ctx := t.Context()
	seedTeamContestantAndContent(t, f, 2, "alice", "12", strings.Repeat("a", 40))
	seedTeamContestantAndContent(t, f, 3, "bob", "13", strings.Repeat("b", 40))
	_, err := f.pool.Exec(ctx, `
  INSERT INTO answers(team_code,problem_code,number,author_name,body,submitted_at,content_commit,max_score,redeploy_rule,deployments_before)
  VALUES (2,'P1',1,'alice','first',now(),repeat('a',40),100,'{}',0),
         (2,'P1',2,'alice','second',now(),repeat('b',40),100,'{}',0),
         (3,'P1',1,'bob','third',now(),repeat('b',40),100,'{}',0);
  INSERT INTO answer_workflows(team_code,problem_code,answer_number,status,claimed_by_discord_id,revision)
  VALUES (2,'P1',2,'IN_PROGRESS','123',4);
  INSERT INTO marking_results(team_code,problem_code,answer_number,judge,marked_score,rationale,created_at,visibility)
  SELECT 2,'P1',1,'judge',i,'ok',now(),'PRIVATE' FROM generate_series(1,2) i;`)
	if err != nil {
		t.Fatal(err)
	}
	answers, err := f.store.ListAnswers(ctx, core.AnswerFilter{})
	if err != nil || len(answers) != 3 {
		t.Fatalf("fixture: %d answers, %v", len(answers), err)
	}

	counter := &detailQueryCounter{}
	config := f.pool.Config()
	config.ConnConfig.Tracer = counter
	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	store := New(pool)
	for _, n := range []int{0, 1, 3, 297} {
		input := make([]core.Answer, n)
		for i := range input {
			input[i] = answers[(i+1)%len(answers)]
		}
		counter.count.Store(0)
		got, err := store.LoadAdminAnswerDetails(ctx, input)
		if err != nil || len(got) != n {
			t.Fatalf("%d answers: got %d, %v", n, len(got), err)
		}
		wantQueries := int64(2)
		if n == 0 {
			wantQueries = 0
		}
		if queries := counter.count.Load(); queries != wantQueries {
			t.Fatalf("%d answers: got %d queries, want %d", n, queries, wantQueries)
		}
		for i, a := range input[:min(n, 3)] {
			team, err := f.store.GetTeam(ctx, a.TeamCode)
			if err != nil {
				t.Fatal(err)
			}
			author, err := f.store.GetContestant(ctx, a.AuthorName)
			if err != nil {
				t.Fatal(err)
			}
			snapshot, err := f.store.GetContent(ctx, a.ContentCommit)
			if err != nil {
				t.Fatal(err)
			}
			workflow, err := f.store.GetAnswerWorkflow(ctx, a.TeamCode, a.ProblemCode, a.Number)
			if err != nil {
				t.Fatal(err)
			}
			want := core.AdminAnswerDetails{Team: team, Author: author, Snapshot: snapshot, Workflow: workflow}
			if !reflect.DeepEqual(got[i], want) {
				t.Fatalf("row %d: got %+v, want %+v", i, got[i], want)
			}
		}
	}
}
