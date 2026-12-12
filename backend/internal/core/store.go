package core

import (
	"context"
	"time"
)

type AdminAnswerDetails struct {
	Team     Team
	Author   Contestant
	Snapshot ContentSnapshot
	Workflow AnswerWorkflow
}

type Store interface {
	Ping(ctx context.Context) error
	ListTeams(ctx context.Context) ([]Team, error)
	GetTeam(ctx context.Context, code int64) (Team, error)
	CreateTeam(ctx context.Context, team Team) (Team, error)
	UpdateTeam(ctx context.Context, code int64, patch TeamPatch) (Team, error)
	DeleteTeam(ctx context.Context, code int64) error
	ListInvitations(ctx context.Context) ([]Invitation, error)
	CreateInvitation(ctx context.Context, invitation Invitation) (Invitation, error)
	ConsumeInvitation(ctx context.Context, code string, now time.Time, contestant Contestant) (Contestant, error)
	RegisterContestant(ctx context.Context, contestant Contestant) (Contestant, error)
	ListContestants(ctx context.Context) ([]Contestant, error)
	GetContestant(ctx context.Context, name string) (Contestant, error)
	GetContestantByDiscord(ctx context.Context, discordID string) (Contestant, error)
	UpdateContestant(ctx context.Context, name string, patch ContestantPatch) (Contestant, error)
	ActiveContent(ctx context.Context) (ContentSnapshot, error)
	GetContent(ctx context.Context, commit string) (ContentSnapshot, error)
	ContentAt(ctx context.Context, at time.Time) (ContentSnapshot, error)
	// ActivateContent makes snapshot the active content and, in the same
	// transaction, sets the ranking freeze to its schedule.yaml value.
	// Activating the active commit again only repairs the freeze.
	ActivateContent(ctx context.Context, snapshot ContentSnapshot, expectedCurrentCommit string) (ContentSnapshot, error)
	// GetContentAsset reads one image stored with the snapshot at commit.
	GetContentAsset(ctx context.Context, commit, name string) (ContentAsset, error)
	// ReplaceActiveSections rewrites the active snapshot's section intervals
	// and the schedule.yaml sections kept beside them (empty clears them).
	// It exists for development tooling only.
	ReplaceActiveSections(ctx context.Context, sections, scheduleSections []Section) (ContentSnapshot, error)
	ListAnswers(ctx context.Context, filter AnswerFilter) ([]Answer, error)
	// LoadAdminAnswerDetails returns one entry per answer, in input order.
	LoadAdminAnswerDetails(ctx context.Context, answers []Answer) ([]AdminAnswerDetails, error)
	GetAnswer(ctx context.Context, teamCode int64, problemCode string, number int32) (Answer, error)
	SubmitAnswer(ctx context.Context, answer Answer, interval time.Duration) (Answer, time.Duration, error)
	// ListAnswerAttachmentInfo returns one answer's attachment names and
	// sizes without their content.
	ListAnswerAttachmentInfo(ctx context.Context, teamCode int64, problemCode string, number int32) ([]AnswerAttachment, error)
	// ListAnswerAttachments returns one answer's attachments with content.
	ListAnswerAttachments(ctx context.Context, teamCode int64, problemCode string, number int32) ([]AnswerAttachment, error)
	ListMarkingResults(ctx context.Context) ([]MarkingResult, error)
	CreateMarkingResult(ctx context.Context, result MarkingResult) (MarkingResult, error)
	DeleteMarkingLineComment(ctx context.Context, markingID string, commentIndex int32, actor string, at time.Time) (MarkingResult, error)
	GetAnswerWorkflow(ctx context.Context, teamCode int64, problemCode string, answerNumber int32) (AnswerWorkflow, error)
	UpdateAnswerWorkflow(ctx context.Context, teamCode int64, problemCode string, answerNumber int32, update WorkflowUpdate) (AnswerWorkflow, error)
	RecalculateScores(ctx context.Context, selections map[int64]map[string]Score, actor string) error
	GetRankingSnapshot(ctx context.Context, frozenAt time.Time) (RankingSnapshot, bool, error)
	PutRankingSnapshot(ctx context.Context, snapshot RankingSnapshot, actor string) (RankingSnapshot, error)
	ListDeployments(ctx context.Context, filter DeploymentFilter) ([]Deployment, error)
	CreateDeployment(ctx context.Context, deployment Deployment) (Deployment, error)
	AppendDeploymentEvent(ctx context.Context, requestID string, event DeploymentEvent, recovery bool) (Deployment, bool, error)
	// SetDeploymentJobID records the gateway's job ID once; setting the same
	// ID again succeeds and a different one is a conflict.
	SetDeploymentJobID(ctx context.Context, requestID, jobID string) error
	GetCompetitionState(ctx context.Context) (CompetitionState, error)
	RevealFinal(ctx context.Context, at time.Time, actor string) (CompetitionState, error)
	UpsertWebPushSubscription(ctx context.Context, subscription WebPushSubscription) error
	DeleteWebPushSubscription(ctx context.Context, contestantName, endpoint string) error
	ListWebPushSubscriptions(ctx context.Context) ([]WebPushSubscription, error)
	ClaimAnnouncementPush(ctx context.Context, announcementSlug, endpoint string, at time.Time) (bool, error)
	ReleaseAnnouncementPush(ctx context.Context, announcementSlug, endpoint string) error
}

type TeamPatch struct {
	Name         *string
	Organization *string
	MemberLimit  *int32
	Color        *string
}

type ContestantPatch struct {
	DisplayName      *string
	SelfIntroduction *string
}

type AnswerFilter struct {
	TeamCode    *int64
	ProblemCode *string
	Before      *time.Time
}

type DeploymentFilter struct {
	TeamCode    *int64
	ProblemCode *string
	// Statuses keeps only deployments whose latest status is listed; nil
	// keeps every status.
	Statuses []DeploymentStatus
}
