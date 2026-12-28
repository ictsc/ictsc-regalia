package core

import "time"

const (
	AnswerInterval = 20 * time.Minute
	PublishDelay   = 20 * time.Minute
)

type Team struct {
	Code         int64
	Name         string
	Organization string
	MemberLimit  int32
	Color        string
}

type DiscordIdentity struct {
	ID          string
	Username    string
	DisplayName string
}

type Contestant struct {
	Name             string
	DisplayName      string
	SelfIntroduction string
	DiscordID        string
	TeamCode         int64
}

type Invitation struct {
	Code      string
	TeamCode  int64
	CreatedAt time.Time
	ExpiresAt time.Time
}

type RedeployRuleType string

const (
	RedeployUnredeployable RedeployRuleType = "UNREDEPLOYABLE"
	RedeployPercentage     RedeployRuleType = "PERCENTAGE_PENALTY"
	RedeployManual         RedeployRuleType = "MANUAL"
)

type RedeployRule struct {
	Type       RedeployRuleType `json:"type" yaml:"type"`
	Threshold  *int32           `json:"penalty_threshold" yaml:"penalty_threshold"`
	Percentage *int32           `json:"penalty_percentage" yaml:"penalty_percentage"`
}

type Problem struct {
	Code                   string       `json:"code" yaml:"code"`
	Title                  string       `json:"title" yaml:"title"`
	MaxScore               int32        `json:"max_score" yaml:"max_score"`
	Category               string       `json:"category" yaml:"category"`
	SectionSlug            string       `json:"section_slug" yaml:"section_slug"`
	Type                   string       `json:"type" yaml:"type"`
	Body                   string       `json:"body" yaml:"-"`
	Explanation            string       `json:"explanation" yaml:"-"`
	BodyPath               string       `json:"body_path,omitempty" yaml:"body_path"`
	ExplanationPath        string       `json:"explanation_path,omitempty" yaml:"explanation_path"`
	Redeploy               RedeployRule `json:"redeploy_rule" yaml:"redeploy_rule"`
	DefaultGraderDiscordID string       `json:"default_grader_discord_id,omitempty" yaml:"default_grader_discord_id,omitempty"`
	// AnswerMaxLength limits answers in characters, not counting line
	// breaks. Zero means DefaultAnswerMaxLength (snapshots stored before the
	// field existed have zero).
	AnswerMaxLength  int32 `json:"answer_max_length,omitempty" yaml:"-"`
	AllowAttachments bool  `json:"allow_attachments,omitempty" yaml:"-"`
}

type Section struct {
	Slug       string    `json:"slug" yaml:"slug"`
	Beginning  time.Time `json:"beginning" yaml:"beginning"`
	Ending     time.Time `json:"ending" yaml:"ending"`
	ProblemIDs []string  `json:"problem_codes,omitempty" yaml:"problems"`
}

type Announcement struct {
	Slug          string    `json:"slug" yaml:"slug"`
	Title         string    `json:"title" yaml:"title"`
	Markdown      string    `json:"markdown" yaml:"-"`
	MarkdownPath  string    `json:"markdown_path,omitempty" yaml:"markdown_path"`
	EffectiveFrom time.Time `json:"effective_from" yaml:"effective_from"`
}

type WebPushSubscription struct {
	ContestantName string
	Endpoint       string
	P256DH         string
	Auth           string
	CreatedAt      time.Time
	UpdatedAt      time.Time
}

type Manifest struct {
	Version       int            `json:"version" yaml:"version"`
	Sections      []Section      `json:"sections" yaml:"sections"`
	Problems      []Problem      `json:"problems" yaml:"problems"`
	Announcements []Announcement `json:"announcements" yaml:"announcements"`
	RuleMarkdown  string         `json:"rule_markdown,omitempty" yaml:"rule_markdown,omitempty"`
	RulePath      string         `json:"rule_path,omitempty" yaml:"rule_path,omitempty"`
	// RankingFreezeAt comes from schedule.yaml and is applied to the
	// competition state when the snapshot is activated.
	RankingFreezeAt *time.Time `json:"ranking_freeze_at,omitempty" yaml:"-"`
	// ScheduleSections keeps the sections as written in schedule.yaml while
	// the development contest phase switch has shifted Sections. It is empty
	// when Sections follow schedule.yaml.
	ScheduleSections []Section `json:"schedule_sections,omitempty" yaml:"-"`
}

type ContentSnapshot struct {
	CommitSHA   string
	Repository  string
	Ref         string
	Manifest    Manifest
	FetchedAt   time.Time
	ActivatedAt time.Time
	// Assets are the images fetched with the snapshot. They are stored on
	// activation and read back individually, never with the snapshot.
	Assets []ContentAsset
}

// ContentAsset is an image from the content repository's images directory,
// referenced from Markdown as /images/<Name>.
type ContentAsset struct {
	Name        string
	ContentType string
	// SHA is the Git blob SHA; identical images share storage and it doubles
	// as the HTTP ETag.
	SHA  string
	Data []byte
}

func (s ContentSnapshot) Problem(code string) (Problem, bool) {
	for _, problem := range s.Manifest.Problems {
		if problem.Code == code {
			return problem, true
		}
	}
	return Problem{}, false
}

func (s ContentSnapshot) Announcement(slug string) (Announcement, bool) {
	for _, announcement := range s.Manifest.Announcements {
		if announcement.Slug == slug {
			return announcement, true
		}
	}
	return Announcement{}, false
}

type Answer struct {
	TeamCode          int64
	ProblemCode       string
	Number            int32
	AuthorName        string
	Body              string
	SubmittedAt       time.Time
	ContentCommit     string
	MaxScore          int32
	RedeployRule      RedeployRule
	DeploymentsBefore int32
	// Attachments carries full content when submitting; answers read back
	// from the store carry only names and sizes.
	Attachments []AnswerAttachment
}

// AnswerChangeKind says what changed on an answer.
type AnswerChangeKind string

const (
	AnswerSubmitted       AnswerChangeKind = "SUBMITTED"
	AnswerWorkflowChanged AnswerChangeKind = "WORKFLOW"
	AnswerMarked          AnswerChangeKind = "MARKED"
)

// AnswerChange is published on every answer change. It carries only the
// answer's identity so that subscribers refetch what they are allowed to see.
type AnswerChange struct {
	TeamCode     int64            `json:"team_code"`
	ProblemCode  string           `json:"problem_code"`
	AnswerNumber int32            `json:"answer_number"`
	Kind         AnswerChangeKind `json:"kind"`
}

// AnswerAttachment is a text log submitted with an answer.
type AnswerAttachment struct {
	Name    string
	Size    int32
	Content string
}

type Visibility string

const (
	VisibilityPrivate Visibility = "PRIVATE"
	VisibilityTeam    Visibility = "TEAM"
	VisibilityPublic  Visibility = "PUBLIC"
)

type MarkingResult struct {
	ID           string
	TeamCode     int64
	ProblemCode  string
	AnswerNumber int32
	Judge        string
	MarkedScore  int32
	Rationale    string
	LineComments []AnswerLineComment
	CreatedAt    time.Time
	Visibility   Visibility
}

type AnswerLineComment struct {
	LineNumber    int32      `json:"line_number"`
	EndLineNumber *int32     `json:"end_line_number,omitempty"`
	Body          string     `json:"body"`
	DeletedAt     *time.Time `json:"deleted_at,omitempty"`
	DeletedBy     *string    `json:"deleted_by,omitempty"`
}

type AnswerWorkflowStatus string

const (
	AnswerWaiting    AnswerWorkflowStatus = "WAITING"
	AnswerInProgress AnswerWorkflowStatus = "IN_PROGRESS"
	AnswerCompleted  AnswerWorkflowStatus = "COMPLETED"
)

type AnswerWorkflow struct {
	Status    AnswerWorkflowStatus
	ClaimedBy string
	Revision  int64
}

type WorkflowUpdate struct {
	ExpectedRevision int64
	Status           *AnswerWorkflowStatus
	Assignment       string
	ActorDiscordID   string
}

type Score struct {
	TeamCode        int64
	ProblemCode     string
	AnswerNumber    int32
	MarkingResultID string
	MarkedScore     int32
	Penalty         int32
	EffectiveScore  int32
	MaxScore        int32
	SubmittedAt     time.Time
	ContentCommit   string
}

type DeploymentStatus string

const (
	DeploymentQueued    DeploymentStatus = "QUEUED"
	DeploymentDeploying DeploymentStatus = "DEPLOYING"
	DeploymentCompleted DeploymentStatus = "COMPLETED"
	DeploymentFailed    DeploymentStatus = "FAILED"
)

type DeploymentEvent struct {
	EventID    string
	OccurredAt time.Time
	Status     DeploymentStatus
	Message    *string
}

type Deployment struct {
	RequestID     string
	TeamCode      int64
	ProblemCode   string
	Revision      int32
	ContentCommit string
	RequestedAt   time.Time
	LatestStatus  DeploymentStatus
	// GatewayJobID is the job a gateway without callbacks created for this
	// request; empty until the gateway reports it.
	GatewayJobID string
	Events       []DeploymentEvent
}

type CompetitionState struct {
	RankingFreezeAt *time.Time
	FinalRevealedAt *time.Time
	UpdatedAt       time.Time
	UpdatedBy       string
}

// ScoreGain is a rise of a team's score, at the submission that earned it.
type ScoreGain struct {
	At     time.Time
	Points int64
}

type RankingEntry struct {
	Rank                      int32
	Team                      Team
	Score                     int64
	LastEffectiveSubmissionAt *time.Time
	// Gains add up to Score, oldest first.
	Gains []ScoreGain
}

type RankingSnapshot struct {
	FrozenAt      time.Time
	ContentCommit string
	Entries       []RankingEntry
}
