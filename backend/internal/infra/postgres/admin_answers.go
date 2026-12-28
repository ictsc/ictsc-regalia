package postgres

import (
	"context"

	"net/http"

	"github.com/ictsc/ictsc-regalia/backend/internal/core"
)

// LoadAdminAnswerDetails enriches only the answers that survived the list filters.
// Fetch the large manifests separately so each commit crosses the wire once.
func (s *Store) LoadAdminAnswerDetails(ctx context.Context, answers []core.Answer) ([]core.AdminAnswerDetails, error) {
	if len(answers) == 0 {
		return nil, nil
	}
	teams := make([]int64, len(answers))
	authors := make([]string, len(answers))
	problems := make([]string, len(answers))
	numbers := make([]int32, len(answers))
	commits := make([]string, 0)
	seen := make(map[string]bool)
	for i, a := range answers {
		teams[i], authors[i], problems[i], numbers[i] = a.TeamCode, a.AuthorName, a.ProblemCode, a.Number
		if !seen[a.ContentCommit] {
			seen[a.ContentCommit] = true
			commits = append(commits, a.ContentCommit)
		}
	}
	snapshots, err := s.answerSnapshots(ctx, commits)
	if err != nil {
		return nil, err
	}

	// For answers without a workflow, match GetAnswerWorkflow
	// without joining all previous markings and multiplying answer rows.
	rows, err := s.pool.Query(ctx, `
		SELECT t.code, t.name, t.organization, t.member_limit, t.color,
		       c.name, c.display_name, c.self_introduction, c.discord_id, c.team_code,
		       COALESCE(w.status, CASE WHEN EXISTS (
		           SELECT 1 FROM marking_results m
		           WHERE (m.team_code, m.problem_code, m.answer_number) =
		                 (a.team_code, a.problem_code, a.answer_number)
		       ) THEN 'COMPLETED' ELSE 'WAITING' END),
		       COALESCE(w.claimed_by_discord_id, ''), COALESCE(w.revision, 0)
		FROM unnest($1::bigint[], $2::text[], $3::text[], $4::integer[])
		     WITH ORDINALITY AS a(team_code, author_name, problem_code, answer_number, ord)
		JOIN teams t ON t.code = a.team_code
		JOIN contestants c ON c.name = a.author_name
		LEFT JOIN answer_workflows w
		  ON (w.team_code, w.problem_code, w.answer_number) =
		     (a.team_code, a.problem_code, a.answer_number)
		ORDER BY a.ord`, teams, authors, problems, numbers)
	if err != nil {
		return nil, dbError(err)
	}
	defer rows.Close()
	details := make([]core.AdminAnswerDetails, 0, len(answers))
	for rows.Next() {
		var d core.AdminAnswerDetails
		t, c, w := &d.Team, &d.Author, &d.Workflow
		if err := rows.Scan(&t.Code, &t.Name, &t.Organization, &t.MemberLimit, &t.Color,
			&c.Name, &c.DisplayName, &c.SelfIntroduction, &c.DiscordID, &c.TeamCode,
			&w.Status, &w.ClaimedBy, &w.Revision); err != nil {
			return nil, dbError(err)
		}
		d.Snapshot = snapshots[answers[len(details)].ContentCommit]
		details = append(details, d)
	}
	if err := rows.Err(); err != nil {
		return nil, dbError(err)
	}
	if len(details) != len(answers) {
		return nil, core.NewError(http.StatusInternalServerError, "internal_error", "Answer references missing team or author")
	}
	return details, nil
}

func (s *Store) answerSnapshots(ctx context.Context, commits []string) (map[string]core.ContentSnapshot, error) {
	rows, err := s.pool.Query(ctx, contentSelect+`WHERE commit_sha=ANY($1::text[])`, commits)
	if err != nil {
		return nil, dbError(err)
	}
	defer rows.Close()
	snapshots := make(map[string]core.ContentSnapshot, len(commits))
	for rows.Next() {
		snapshot, err := scanContent(rows)
		if err != nil {
			return nil, err
		}
		snapshots[snapshot.CommitSHA] = snapshot
	}
	if err := rows.Err(); err != nil {
		return nil, dbError(err)
	}
	if len(snapshots) != len(commits) {
		return nil, core.NewError(http.StatusNotFound, "content_not_found", "Content snapshot was not found")
	}
	return snapshots, nil
}
