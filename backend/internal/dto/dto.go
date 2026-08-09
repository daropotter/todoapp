package dto

import "time"

// ---------- Common ----------

type ULID string

type Stage string

const (
	StageInbox  Stage = "INBOX"
	StageActive Stage = "ACTIVE"
	StageDone   Stage = "DONE"
)

type StatusStage string

const (
	StatusStageActive StatusStage = "ACTIVE"
	StatusStageDone   StatusStage = "DONE"
)

type ViewType string

const (
	ViewInbox    ViewType = "INBOX"
	ViewList     ViewType = "LIST"
	ViewSchedule ViewType = "SCHEDULE"
	ViewBoard    ViewType = "BOARD"
	ViewTable    ViewType = "TABLE"
)

type ScopeType string

const (
	ScopeWorkspace ScopeType = "WORKSPACE"
	ScopeGlobal    ScopeType = "GLOBAL"
)

type InboxDisposition string

const (
	InboxDispNone     InboxDisposition = "NONE"
	InboxDispRejected InboxDisposition = "REJECTED"
)

type ErrorResponse struct {
	Error struct {
		Code    string `json:"code"`
		Message string `json:"message"`
		Details []struct {
			Field  string `json:"field,omitempty"`
			Reason string `json:"reason,omitempty"`
		} `json:"details,omitempty"`
	} `json:"error"`
}

type TokensDTO struct {
	AccessToken  string `json:"accessToken"`
	RefreshToken string `json:"refreshToken"`
}

// ---------- User ----------

type UserDTO struct {
	ID          ULID      `json:"id"`
	Email       string    `json:"email"`
	DisplayName string    `json:"displayName"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Version     int64     `json:"version"`
}

type UserSettingsDTO struct {
	Timezone               string `json:"timezone"`
	InboxDefaultSnoozeTime string `json:"inboxDefaultSnoozeTime"` // "HH:MM:SS"
	InboxSpoiledAfterDays  int    `json:"inboxSpoiledAfterDays"`
	Version                int64  `json:"version"`
}

type RegisterRequest struct {
	Email                  string `json:"email"`
	Password               string `json:"password"`
	DisplayName            string `json:"displayName"`
	CreateDefaultWorkspace bool   `json:"createDefaultWorkspace"`
	DefaultWorkspaceName   string `json:"defaultWorkspaceName"`
}

type AuthResponse struct {
	User   UserDTO   `json:"user"`
	Tokens TokensDTO `json:"tokens"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type GoogleAuthRequest struct {
	IDToken string `json:"idToken"`
}

type RefreshRequest struct {
	RefreshToken string `json:"refreshToken"`
}

type RefreshResponse struct {
	AccessToken  string `json:"accessToken"`
	RefreshToken string `json:"refreshToken"`
}

// ---------- Workflows ----------

type WorkflowTriggerType string

const (
	WorkflowTriggerManual       WorkflowTriggerType = "manual"
	WorkflowTriggerNewLead      WorkflowTriggerType = "new_lead"
	WorkflowTriggerDailyDigest  WorkflowTriggerType = "daily_digest"
	WorkflowTriggerProjectDelay WorkflowTriggerType = "project_delay"
)

type WorkflowActionType string

const (
	WorkflowActionDraftReply    WorkflowActionType = "draft_reply"
	WorkflowActionCreateSummary WorkflowActionType = "create_summary"
	WorkflowActionFlagTask      WorkflowActionType = "flag_task"
)

type WorkflowStepDTO struct {
	ID           ULID               `json:"id"`
	ActionType   WorkflowActionType `json:"actionType"`
	Instructions string             `json:"instructions"`
}

type WorkflowRunDTO struct {
	ID          ULID      `json:"id"`
	WorkflowID  ULID      `json:"workflowId"`
	Status      string    `json:"status"`
	Output      string    `json:"output"`
	StartedAt   time.Time `json:"startedAt"`
	CompletedAt time.Time `json:"completedAt"`
}

type WorkflowDTO struct {
	ID          ULID                `json:"id"`
	OwnerUserID ULID                `json:"ownerUserId"`
	Name        string              `json:"name"`
	TriggerType WorkflowTriggerType `json:"triggerType"`
	Steps       []WorkflowStepDTO   `json:"steps"`
	CreatedAt   time.Time           `json:"createdAt"`
	UpdatedAt   time.Time           `json:"updatedAt"`
	Version     int64               `json:"version"`
	LastRun     *WorkflowRunDTO     `json:"lastRun,omitempty"`
}

type ListWorkflowsResponse struct {
	Items []WorkflowDTO `json:"items"`
}

type CreateWorkflowRequest struct {
	Name        string               `json:"name"`
	TriggerType WorkflowTriggerType  `json:"triggerType"`
	Steps       []CreateWorkflowStep `json:"steps"`
}

type CreateWorkflowStep struct {
	ActionType   WorkflowActionType `json:"actionType"`
	Instructions string             `json:"instructions"`
}

type UpdateWorkflowRequest struct {
	Name            *string              `json:"name,omitempty"`
	TriggerType     *WorkflowTriggerType `json:"triggerType,omitempty"`
	Steps           []CreateWorkflowStep `json:"steps,omitempty"`
	ExpectedVersion *int64               `json:"expectedVersion,omitempty"`
}

type RunWorkflowResponse struct {
	Run WorkflowRunDTO `json:"run"`
}

type PatchMeRequest struct {
	DisplayName     *string `json:"displayName,omitempty"`
	ExpectedVersion *int64  `json:"expectedVersion,omitempty"`
}

type PatchUserSettingsRequest struct {
	Timezone               *string `json:"timezone,omitempty"`
	InboxDefaultSnoozeTime *string `json:"inboxDefaultSnoozeTime,omitempty"` // "HH:MM:SS"
	InboxSpoiledAfterDays  *int    `json:"inboxSpoiledAfterDays,omitempty"`
	ExpectedVersion        *int64  `json:"expectedVersion,omitempty"`
}

// ---------- Workspace ----------

type WorkspaceSummaryDTO struct {
	ID        ULID      `json:"id"`
	Name      string    `json:"name"`
	Role      string    `json:"role"` // "owner"|"member"
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
	Version   int64     `json:"version"`
}

type ListWorkspacesResponse struct {
	Items []WorkspaceSummaryDTO `json:"items"`
}

type CreateWorkspaceRequest struct {
	Name                  string `json:"name"`
	CreateDefaultTemplate bool   `json:"createDefaultTemplate"`
}

type WorkspaceDTO struct {
	ID          ULID      `json:"id"`
	Name        string    `json:"name"`
	OwnerUserID ULID      `json:"ownerUserId"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Version     int64     `json:"version"`
}

type PatchWorkspaceRequest struct {
	Name            *string `json:"name,omitempty"`
	ExpectedVersion *int64  `json:"expectedVersion,omitempty"`
}

type WorkspaceMemberDTO struct {
	WorkspaceID ULID      `json:"workspaceId"`
	UserID      ULID      `json:"userId"`
	Role        string    `json:"role"` // owner|member
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Version     int64     `json:"version"`
}

type ListWorkspaceMembersResponse struct {
	Items []WorkspaceMemberDTO `json:"items"`
}

// ---------- Templates ----------

type WorkspaceTemplateDTO struct {
	ID          ULID      `json:"id"`
	WorkspaceID ULID      `json:"workspaceId"`
	Name        string    `json:"name"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Version     int64     `json:"version"`
}

type ListTemplatesResponse struct {
	Items []WorkspaceTemplateDTO `json:"items"`
}

type CreateTemplateRequest struct {
	Name string `json:"name"`
}

// ---------- Projects ----------

type ProjectDTO struct {
	ID          ULID      `json:"id"`
	WorkspaceID ULID      `json:"workspaceId"`
	Name        string    `json:"name"`
	Color       *string   `json:"color,omitempty"`
	TemplateID  *ULID     `json:"templateId,omitempty"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Version     int64     `json:"version"`
}

type ListProjectsResponse struct {
	Items      []ProjectDTO `json:"items"`
	NextCursor *string      `json:"nextCursor,omitempty"`
}

type CreateProjectRequest struct {
	Name       string  `json:"name"`
	Color      *string `json:"color,omitempty"`
	TemplateID *ULID   `json:"templateId,omitempty"`
}

type CreateProjectResponse struct {
	Project ProjectDTO `json:"project"`
	Copied  struct {
		Statuses int `json:"statuses"`
		Fields   int `json:"fields"`
	} `json:"copied"`
}

type PatchProjectRequest struct {
	Name            *string `json:"name,omitempty"`
	Color           *string `json:"color,omitempty"`
	ExpectedVersion *int64  `json:"expectedVersion,omitempty"`
}

// ---------- Statuses ----------

type ProjectStatusDTO struct {
	ID              ULID        `json:"id"`
	ProjectID       ULID        `json:"projectId"`
	Name            string      `json:"name"`
	Stage           StatusStage `json:"stage"`
	SortOrder       int         `json:"sortOrder"`
	IsDefaultActive bool        `json:"isDefaultActive"`
	CreatedAt       time.Time   `json:"createdAt"`
	UpdatedAt       time.Time   `json:"updatedAt"`
	Version         int64       `json:"version"`
}

type ListProjectStatusesResponse struct {
	Items []ProjectStatusDTO `json:"items"`
}

type CreateProjectStatusRequest struct {
	Name      string      `json:"name"`
	Stage     StatusStage `json:"stage"`
	SortOrder int         `json:"sortOrder"`
}

type PatchProjectStatusRequest struct {
	Name            *string      `json:"name,omitempty"`
	Stage           *StatusStage `json:"stage,omitempty"`
	SortOrder       *int         `json:"sortOrder,omitempty"`
	IsDefaultActive *bool        `json:"isDefaultActive,omitempty"`
	ExpectedVersion *int64       `json:"expectedVersion,omitempty"`
}

type DeleteStatusRequest struct {
	MigrateToStatusID ULID `json:"migrateToStatusId"`
}

// ---------- Fields ----------

type FieldType string

const (
	FieldText   FieldType = "text"
	FieldNumber FieldType = "number"
	FieldDate   FieldType = "date"
	FieldSelect FieldType = "select"
	FieldBool   FieldType = "bool"
)

type DefaultKind string

const (
	DefaultNone    DefaultKind = "none"
	DefaultStatic  DefaultKind = "static"
	DefaultDynamic DefaultKind = "dynamic"
)

type FieldDefaultDTO struct {
	Kind  DefaultKind `json:"kind"`
	Value any         `json:"value,omitempty"` // static: typed, dynamic: e.g. "today"|"tomorrow"
}

type ProjectFieldDTO struct {
	ID         ULID            `json:"id"`
	ProjectID  ULID            `json:"projectId"`
	Name       string          `json:"name"`
	FieldType  FieldType       `json:"fieldType"`
	IsRequired bool            `json:"isRequired"`
	Default    FieldDefaultDTO `json:"default"`
	SortOrder  int             `json:"sortOrder"`
	CreatedAt  time.Time       `json:"createdAt"`
	UpdatedAt  time.Time       `json:"updatedAt"`
	Version    int64           `json:"version"`
}

type ListProjectFieldsResponse struct {
	Items []ProjectFieldDTO `json:"items"`
}

type CreateProjectFieldRequest struct {
	Name       string          `json:"name"`
	FieldType  FieldType       `json:"fieldType"`
	IsRequired bool            `json:"isRequired"`
	Default    FieldDefaultDTO `json:"default"`
	SortOrder  int             `json:"sortOrder"`
}

type PatchProjectFieldRequest struct {
	Name            *string          `json:"name,omitempty"`
	IsRequired      *bool            `json:"isRequired,omitempty"`
	Default         *FieldDefaultDTO `json:"default,omitempty"`
	SortOrder       *int             `json:"sortOrder,omitempty"`
	ExpectedVersion *int64           `json:"expectedVersion,omitempty"`
}

type FieldOptionDTO struct {
	ID        ULID      `json:"id"`
	FieldID   ULID      `json:"fieldId"`
	Label     string    `json:"label"`
	Color     *string   `json:"color,omitempty"`
	SortOrder int       `json:"sortOrder"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
	Version   int64     `json:"version"`
}

type ListFieldOptionsResponse struct {
	Items []FieldOptionDTO `json:"items"`
}

type CreateFieldOptionRequest struct {
	Label     string  `json:"label"`
	Color     *string `json:"color,omitempty"`
	SortOrder int     `json:"sortOrder"`
}

type PatchFieldOptionRequest struct {
	Label           *string `json:"label,omitempty"`
	Color           *string `json:"color,omitempty"`
	SortOrder       *int    `json:"sortOrder,omitempty"`
	ExpectedVersion *int64  `json:"expectedVersion,omitempty"`
}

type FieldRequirementDTO struct {
	FieldID    ULID        `json:"fieldId"`
	Stage      StatusStage `json:"stage"` // ACTIVE|DONE
	StatusID   *ULID       `json:"statusId,omitempty"`
	IsRequired bool        `json:"isRequired"`
}

type PutFieldRequirementsRequest struct {
	Items []FieldRequirementDTO `json:"items"`
}

type ListFieldRequirementsResponse struct {
	Items []FieldRequirementDTO `json:"items"`
}

// ---------- Task + Values ----------

type TaskDTO struct {
	ID          ULID    `json:"id"`
	WorkspaceID ULID    `json:"workspaceId"`
	ProjectID   *ULID   `json:"projectId,omitempty"`
	StatusID    *ULID   `json:"statusId,omitempty"`
	Stage       Stage   `json:"stage"`
	Title       string  `json:"title"`
	Notes       *string `json:"notes,omitempty"`

	CreatedBy  ULID  `json:"createdBy"`
	AssignedTo *ULID `json:"assignedTo,omitempty"`

	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
	Version   int64     `json:"version"`

	InboxEnteredAt   *time.Time       `json:"inboxEnteredAt,omitempty"`
	SnoozedUntil     *time.Time       `json:"snoozedUntil,omitempty"`
	InboxDisposition InboxDisposition `json:"inboxDisposition"`
	RejectedAt       *time.Time       `json:"rejectedAt,omitempty"`

	DoneAt       *time.Time `json:"doneAt,omitempty"`
	DeadlineDate *string    `json:"deadlineDate,omitempty"` // "YYYY-MM-DD"

	DeletedAt *time.Time `json:"deletedAt,omitempty"`
	DeletedBy *ULID      `json:"deletedBy,omitempty"`

	SourceType *string `json:"sourceType,omitempty"`
	ExternalID *string `json:"externalId,omitempty"`
	SourceMeta any     `json:"sourceMeta,omitempty"`
}

type FieldValueKind string

const (
	ValueText   FieldValueKind = "text"
	ValueNumber FieldValueKind = "number"
	ValueDate   FieldValueKind = "date"
	ValueSelect FieldValueKind = "select"
	ValueBool   FieldValueKind = "bool"
)

type FieldValueDTO struct {
	FieldID ULID           `json:"fieldId"`
	Kind    FieldValueKind `json:"kind"`

	// dokładnie jedno z poniższych:
	Text     *string  `json:"text,omitempty"`
	Number   *float64 `json:"number,omitempty"`
	Date     *string  `json:"date,omitempty"` // "YYYY-MM-DD"
	Bool     *bool    `json:"bool,omitempty"`
	OptionID *ULID    `json:"optionId,omitempty"` // select

	UpdatedAt time.Time `json:"updatedAt"`
	Version   int64     `json:"version"`
}

type ListTaskFieldsResponse struct {
	Items []FieldValueDTO `json:"items"`
}

type PutTaskFieldsRequest struct {
	Items []FieldValueDTO `json:"items"`
}

// Create/update task

type CreateTaskRequest struct {
	WorkspaceID  ULID            `json:"workspaceId"`
	ProjectID    *ULID           `json:"projectId,omitempty"`
	StatusID     *ULID           `json:"statusId,omitempty"`
	Title        string          `json:"title"`
	Notes        *string         `json:"notes,omitempty"`
	DeadlineDate *string         `json:"deadlineDate,omitempty"`
	AssignedTo   *ULID           `json:"assignedTo,omitempty"`
	FieldValues  []FieldValueDTO `json:"fieldValues,omitempty"`
}

type CreateTaskResponse struct {
	Task        TaskDTO         `json:"task"`
	FieldValues []FieldValueDTO `json:"fieldValues,omitempty"`
}

type PatchTaskRequest struct {
	Title           *string `json:"title,omitempty"`
	Notes           *string `json:"notes,omitempty"`
	DeadlineDate    *string `json:"deadlineDate,omitempty"`
	StatusID        *ULID   `json:"statusId,omitempty"`
	AssignedTo      *ULID   `json:"assignedTo,omitempty"`
	ExpectedVersion *int64  `json:"expectedVersion,omitempty"`
}

// Search/list

type ListTasksResponse struct {
	Items      []TaskDTO `json:"items"`
	NextCursor *string   `json:"nextCursor,omitempty"`
}

// ---------- Inbox Actions ----------

type ListInboxResponse struct {
	Items      []TaskDTO `json:"items"`
	NextCursor *string   `json:"nextCursor,omitempty"`
}

type AcceptInboxRequest struct {
	ProjectID    ULID            `json:"projectId"`
	StatusID     *ULID           `json:"statusId,omitempty"` // jeśli nil -> default active
	DeadlineDate *string         `json:"deadlineDate,omitempty"`
	AssignedTo   *ULID           `json:"assignedTo,omitempty"`
	FieldValues  []FieldValueDTO `json:"fieldValues,omitempty"`
}

type SnoozeInboxRequest struct {
	UntilUTC time.Time `json:"untilUtc"`
}

type RejectInboxRequest struct {
	Reason *string `json:"reason,omitempty"`
}

// Proposals

type ProposalDTO struct {
	FieldID     ULID           `json:"fieldId"`
	Kind        FieldValueKind `json:"kind"`
	Text        *string        `json:"text,omitempty"`
	Number      *float64       `json:"number,omitempty"`
	Date        *string        `json:"date,omitempty"`
	Bool        *bool          `json:"bool,omitempty"`
	OptionID    *ULID          `json:"optionId,omitempty"`
	Source      string         `json:"source"`
	Confidence  *float64       `json:"confidence,omitempty"`
	ExtractedAt time.Time      `json:"extractedAt"`
}

type ListProposalsResponse struct {
	Items []ProposalDTO `json:"items"`
}

// ---------- Views + Rank ----------

type ViewDTO struct {
	ID          ULID      `json:"id"`
	OwnerUserID ULID      `json:"ownerUserId"`
	ScopeType   ScopeType `json:"scopeType"`
	WorkspaceID *ULID     `json:"workspaceId,omitempty"` // when WORKSPACE
	Name        string    `json:"name"`
	ViewType    ViewType  `json:"viewType"`
	Settings    any       `json:"settings"` // JSON blob dla MVP
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Version     int64     `json:"version"`
}

type ListViewsResponse struct {
	Items []ViewDTO `json:"items"`
}

type CreateViewRequest struct {
	Name         string    `json:"name"`
	ViewType     ViewType  `json:"viewType"`
	ScopeType    ScopeType `json:"scopeType"`
	WorkspaceID  *ULID     `json:"workspaceId,omitempty"`
	WorkspaceIDs []ULID    `json:"workspaceIds,omitempty"` // for GLOBAL
	Settings     any       `json:"settings"`
}

type PatchViewRequest struct {
	Name            *string `json:"name,omitempty"`
	Settings        any     `json:"settings,omitempty"`
	WorkspaceID     *ULID   `json:"workspaceId,omitempty"`
	WorkspaceIDs    []ULID  `json:"workspaceIds,omitempty"`
	ExpectedVersion *int64  `json:"expectedVersion,omitempty"`
}

type RankItemDTO struct {
	TaskID ULID   `json:"taskId"`
	Rank   string `json:"rank"`
}

type GetViewRankResponse struct {
	Items      []RankItemDTO `json:"items"`
	NextCursor *string       `json:"nextCursor,omitempty"`
}

type PutViewRankRequest struct {
	Items []RankItemDTO `json:"items"`
}

// ---------- Inbox rules ----------

type InboxRuleDTO struct {
	ID          ULID      `json:"id"`
	WorkspaceID ULID      `json:"workspaceId"`
	Name        string    `json:"name"`
	IsEnabled   bool      `json:"isEnabled"`
	Priority    int       `json:"priority"`
	Conditions  any       `json:"conditions"`
	Action      any       `json:"action"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
	Version     int64     `json:"version"`
}

type ListInboxRulesResponse struct {
	Items []InboxRuleDTO `json:"items"`
}

type CreateInboxRuleRequest struct {
	Name       string `json:"name"`
	Priority   int    `json:"priority"`
	IsEnabled  bool   `json:"isEnabled"`
	Conditions any    `json:"conditions"`
	Action     any    `json:"action"`
}

type PatchInboxRuleRequest struct {
	Name            *string `json:"name,omitempty"`
	Priority        *int    `json:"priority,omitempty"`
	IsEnabled       *bool   `json:"isEnabled,omitempty"`
	Conditions      any     `json:"conditions,omitempty"`
	Action          any     `json:"action,omitempty"`
	ExpectedVersion *int64  `json:"expectedVersion,omitempty"`
}

type TestRuleResponse struct {
	Matches       int    `json:"matches"`
	SampleTaskIDs []ULID `json:"sampleTaskIds,omitempty"`
}

// ---------- Sync ----------

type SyncPullRequest struct {
	SinceToken   *string `json:"sinceToken,omitempty"`
	Limit        int     `json:"limit"`
	WorkspaceIDs []ULID  `json:"workspaceIds"`
}

type UpsertsAndDeletes[T any] struct {
	Upserts []T `json:"upserts"`
	Deletes []struct {
		ID        ULID      `json:"id"`
		DeletedAt time.Time `json:"deletedAt"`
	} `json:"deletes"`
}

type SyncPullResponse struct {
	NextToken string `json:"nextToken"`
	Entities  struct {
		Workspaces      UpsertsAndDeletes[WorkspaceDTO]     `json:"workspaces"`
		Projects        UpsertsAndDeletes[ProjectDTO]       `json:"projects"`
		Statuses        UpsertsAndDeletes[ProjectStatusDTO] `json:"statuses"`
		Fields          UpsertsAndDeletes[ProjectFieldDTO]  `json:"fields"`
		FieldOptions    UpsertsAndDeletes[FieldOptionDTO]   `json:"fieldOptions"`
		Tasks           UpsertsAndDeletes[TaskDTO]          `json:"tasks"`
		TaskFieldValues UpsertsAndDeletes[FieldValueDTO]    `json:"taskFieldValues"`
		Views           UpsertsAndDeletes[ViewDTO]          `json:"views"`
		ViewTaskRank    UpsertsAndDeletes[RankItemDTO]      `json:"viewTaskRank"`
		InboxRules      UpsertsAndDeletes[InboxRuleDTO]     `json:"inboxRules"`
	} `json:"entities"`
}

type SyncMutation struct {
	Type             string `json:"type"`
	ID               *ULID  `json:"id,omitempty"`
	Patch            any    `json:"patch,omitempty"`
	BaseVersion      *int64 `json:"baseVersion,omitempty"`
	ClientMutationID string `json:"clientMutationId"`
}

type SyncPushRequest struct {
	Mutations []SyncMutation `json:"mutations"`
}

type SyncPushResult struct {
	ClientMutationID string         `json:"clientMutationId"`
	Status           string         `json:"status"` // applied|conflict|error
	NewVersion       *int64         `json:"newVersion,omitempty"`
	ServerEntity     any            `json:"serverEntity,omitempty"`
	Error            *ErrorResponse `json:"error,omitempty"`
}

type SyncPushResponse struct {
	Results []SyncPushResult `json:"results"`
}
