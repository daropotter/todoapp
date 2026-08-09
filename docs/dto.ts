export type ULID = string;

export type Stage = "INBOX" | "ACTIVE" | "DONE";
export type StatusStage = "ACTIVE" | "DONE";
export type ViewType = "INBOX" | "LIST" | "SCHEDULE" | "BOARD" | "TABLE";
export type ScopeType = "WORKSPACE" | "GLOBAL";
export type InboxDisposition = "NONE" | "REJECTED";

export interface TokensDTO {
  accessToken: string;
  refreshToken: string;
}

export interface UserDTO {
  id: ULID;
  email: string;
  displayName: string;
  createdAt: string; // RFC3339 UTC
  updatedAt: string;
  version: number;
}

export interface UserSettingsDTO {
  timezone: string;
  inboxDefaultSnoozeTime: string; // "HH:MM:SS"
  inboxSpoiledAfterDays: number;
  version: number;
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
  createDefaultWorkspace: boolean;
  defaultWorkspaceName: string;
}

export interface AuthResponse {
  user: UserDTO;
  tokens: TokensDTO;
}

export interface LoginRequest { email: string; password: string; }
export interface GoogleAuthRequest { idToken: string; }
export interface RefreshRequest { refreshToken: string; }
export interface RefreshResponse { accessToken: string; refreshToken: string; }

export interface PatchMeRequest {
  displayName?: string;
  expectedVersion?: number;
}

export interface PatchUserSettingsRequest {
  timezone?: string;
  inboxDefaultSnoozeTime?: string; // "HH:MM:SS"
  inboxSpoiledAfterDays?: number;
  expectedVersion?: number;
}

// ---- Workspace ----

export interface WorkspaceSummaryDTO {
  id: ULID;
  name: string;
  role: "owner" | "member";
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ListWorkspacesResponse { items: WorkspaceSummaryDTO[]; }

export interface CreateWorkspaceRequest {
  name: string;
  createDefaultTemplate: boolean;
}

export interface WorkspaceDTO {
  id: ULID;
  name: string;
  ownerUserId: ULID;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface PatchWorkspaceRequest {
  name?: string;
  expectedVersion?: number;
}

export interface WorkspaceMemberDTO {
  workspaceId: ULID;
  userId: ULID;
  role: "owner" | "member";
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ListWorkspaceMembersResponse { items: WorkspaceMemberDTO[]; }

// ---- Templates ----

export interface WorkspaceTemplateDTO {
  id: ULID;
  workspaceId: ULID;
  name: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}
export interface ListTemplatesResponse { items: WorkspaceTemplateDTO[]; }
export interface CreateTemplateRequest { name: string; }

// ---- Projects ----

export interface ProjectDTO {
  id: ULID;
  workspaceId: ULID;
  name: string;
  color?: string | null;
  templateId?: ULID | null;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ListProjectsResponse {
  items: ProjectDTO[];
  nextCursor?: string | null;
}

export interface CreateProjectRequest {
  name: string;
  color?: string | null;
  templateId?: ULID | null;
}

export interface CreateProjectResponse {
  project: ProjectDTO;
  copied: { statuses: number; fields: number };
}

export interface PatchProjectRequest {
  name?: string;
  color?: string | null;
  expectedVersion?: number;
}

// ---- Statuses ----

export interface ProjectStatusDTO {
  id: ULID;
  projectId: ULID;
  name: string;
  stage: StatusStage;
  sortOrder: number;
  isDefaultActive: boolean;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ListProjectStatusesResponse { items: ProjectStatusDTO[]; }

export interface CreateProjectStatusRequest {
  name: string;
  stage: StatusStage;
  sortOrder: number;
}

export interface PatchProjectStatusRequest {
  name?: string;
  stage?: StatusStage;
  sortOrder?: number;
  isDefaultActive?: boolean;
  expectedVersion?: number;
}

export interface DeleteStatusRequest { migrateToStatusId: ULID; }

// ---- Fields ----

export type FieldType = "text" | "number" | "date" | "select" | "bool";
export type DefaultKind = "none" | "static" | "dynamic";

export interface FieldDefaultDTO {
  kind: DefaultKind;
  value?: unknown; // static typed, dynamic: "today"|"tomorrow"
}

export interface ProjectFieldDTO {
  id: ULID;
  projectId: ULID;
  name: string;
  fieldType: FieldType;
  isRequired: boolean;
  default: FieldDefaultDTO;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ListProjectFieldsResponse { items: ProjectFieldDTO[]; }

export interface CreateProjectFieldRequest {
  name: string;
  fieldType: FieldType;
  isRequired: boolean;
  default: FieldDefaultDTO;
  sortOrder: number;
}

export interface PatchProjectFieldRequest {
  name?: string;
  isRequired?: boolean;
  default?: FieldDefaultDTO;
  sortOrder?: number;
  expectedVersion?: number;
}

export interface FieldOptionDTO {
  id: ULID;
  fieldId: ULID;
  label: string;
  color?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ListFieldOptionsResponse { items: FieldOptionDTO[]; }
export interface CreateFieldOptionRequest { label: string; color?: string | null; sortOrder: number; }
export interface PatchFieldOptionRequest { label?: string; color?: string | null; sortOrder?: number; expectedVersion?: number; }

export interface FieldRequirementDTO {
  fieldId: ULID;
  stage: StatusStage;
  statusId?: ULID | null;
  isRequired: boolean;
}

export interface PutFieldRequirementsRequest { items: FieldRequirementDTO[]; }
export interface ListFieldRequirementsResponse { items: FieldRequirementDTO[]; }

// ---- Tasks ----

export type FieldValueKind = "text" | "number" | "date" | "select" | "bool";

export interface FieldValueDTO {
  fieldId: ULID;
  kind: FieldValueKind;
  text?: string;
  number?: number;
  date?: string;      // "YYYY-MM-DD"
  bool?: boolean;
  optionId?: ULID;
  updatedAt: string;
  version: number;
}

export interface TaskDTO {
  id: ULID;
  workspaceId: ULID;
  projectId?: ULID | null;
  statusId?: ULID | null;
  stage: Stage;
  title: string;
  notes?: string | null;

  createdBy: ULID;
  assignedTo?: ULID | null;

  createdAt: string;
  updatedAt: string;
  version: number;

  inboxEnteredAt?: string | null;
  snoozedUntil?: string | null;
  inboxDisposition: InboxDisposition;
  rejectedAt?: string | null;

  doneAt?: string | null;
  deadlineDate?: string | null;

  deletedAt?: string | null;
  deletedBy?: ULID | null;

  sourceType?: string | null;
  externalId?: string | null;
  sourceMeta?: unknown;
}

export interface ListTasksResponse { items: TaskDTO[]; nextCursor?: string | null; }

export interface CreateTaskRequest {
  workspaceId: ULID;
  projectId?: ULID | null;
  statusId?: ULID | null;
  title: string;
  notes?: string | null;
  deadlineDate?: string | null;
  assignedTo?: ULID | null;
  fieldValues?: FieldValueDTO[];
}

export interface CreateTaskResponse {
  task: TaskDTO;
  fieldValues?: FieldValueDTO[];
}

export interface PatchTaskRequest {
  title?: string;
  notes?: string | null;
  deadlineDate?: string | null;
  statusId?: ULID | null;
  assignedTo?: ULID | null;
  expectedVersion?: number;
}

export interface ListTaskFieldsResponse { items: FieldValueDTO[]; }
export interface PutTaskFieldsRequest { items: FieldValueDTO[]; }

// ---- Inbox ----

export interface ListInboxResponse { items: TaskDTO[]; nextCursor?: string | null; }

export interface AcceptInboxRequest {
  projectId: ULID;
  statusId?: ULID | null;
  deadlineDate?: string | null;
  assignedTo?: ULID | null;
  fieldValues?: FieldValueDTO[];
}

export interface SnoozeInboxRequest { untilUtc: string; }
export interface RejectInboxRequest { reason?: string | null; }

export interface ProposalDTO {
  fieldId: ULID;
  kind: FieldValueKind;
  text?: string;
  number?: number;
  date?: string;
  bool?: boolean;
  optionId?: ULID;
  source: string;
  confidence?: number | null;
  extractedAt: string;
}
export interface ListProposalsResponse { items: ProposalDTO[]; }

// ---- Views ----

export interface ViewDTO {
  id: ULID;
  ownerUserId: ULID;
  scopeType: ScopeType;
  workspaceId?: ULID | null;
  name: string;
  viewType: ViewType;
  settings: unknown; // JSON blob
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface ListViewsResponse { items: ViewDTO[]; }

export interface CreateViewRequest {
  name: string;
  viewType: ViewType;
  scopeType: ScopeType;
  workspaceId?: ULID | null;
  workspaceIds?: ULID[];
  settings: unknown;
}

export interface PatchViewRequest {
  name?: string;
  settings?: unknown;
  workspaceId?: ULID | null;
  workspaceIds?: ULID[];
  expectedVersion?: number;
}

export interface RankItemDTO { taskId: ULID; rank: string; }
export interface GetViewRankResponse { items: RankItemDTO[]; nextCursor?: string | null; }
export interface PutViewRankRequest { items: RankItemDTO[]; }

// ---- Inbox rules ----

export interface InboxRuleDTO {
  id: ULID;
  workspaceId: ULID;
  name: string;
  isEnabled: boolean;
  priority: number;
  conditions: unknown;
  action: unknown;
  createdAt: string;
  updatedAt: string;
  version: number;
}
export interface ListInboxRulesResponse { items: InboxRuleDTO[]; }
export interface CreateInboxRuleRequest { name: string; priority: number; isEnabled: boolean; conditions: unknown; action: unknown; }
export interface PatchInboxRuleRequest { name?: string; priority?: number; isEnabled?: boolean; conditions?: unknown; action?: unknown; expectedVersion?: number; }
export interface TestRuleResponse { matches: number; sampleTaskIds?: ULID[]; }

// ---- Sync ----

export interface SyncPullRequest {
  sinceToken?: string | null;
  limit: number;
  workspaceIds: ULID[];
}

export interface UpsertsAndDeletes<T> {
  upserts: T[];
  deletes: { id: ULID; deletedAt: string }[];
}

export interface SyncPullResponse {
  nextToken: string;
  entities: {
    workspaces: UpsertsAndDeletes<WorkspaceDTO>;
    projects: UpsertsAndDeletes<ProjectDTO>;
    statuses: UpsertsAndDeletes<ProjectStatusDTO>;
    fields: UpsertsAndDeletes<ProjectFieldDTO>;
    fieldOptions: UpsertsAndDeletes<FieldOptionDTO>;
    tasks: UpsertsAndDeletes<TaskDTO>;
    taskFieldValues: UpsertsAndDeletes<FieldValueDTO>;
    views: UpsertsAndDeletes<ViewDTO>;
    viewTaskRank: UpsertsAndDeletes<RankItemDTO>;
    inboxRules: UpsertsAndDeletes<InboxRuleDTO>;
  };
}

export interface SyncMutation {
  type: string;
  id?: ULID;
  patch?: unknown;
  baseVersion?: number;
  clientMutationId: string;
}

export interface SyncPushRequest { mutations: SyncMutation[]; }

export interface SyncPushResult {
  clientMutationId: string;
  status: "applied" | "conflict" | "error";
  newVersion?: number;
  serverEntity?: unknown;
  error?: { code: string; message: string; details?: { field?: string; reason?: string }[] };
}

export interface SyncPushResponse { results: SyncPushResult[]; }
