export type ULID = string;

export type Stage = 'INBOX' | 'ACTIVE' | 'DONE';
export type StatusStage = 'ACTIVE' | 'DONE';
export type ViewType = 'INBOX' | 'LIST' | 'SCHEDULE' | 'BOARD' | 'TABLE';
export type ScopeType = 'WORKSPACE' | 'GLOBAL';
export type InboxDisposition = 'NONE' | 'REJECTED';
export type FieldType = 'text' | 'number' | 'date' | 'select' | 'bool';
export type DefaultKind = 'none' | 'static' | 'dynamic';
export type FieldValueKind = 'text' | 'number' | 'date' | 'select' | 'bool';
export type WorkflowTriggerType = 'manual' | 'new_lead' | 'daily_digest' | 'project_delay';
export type WorkflowActionType = 'draft_reply' | 'create_summary' | 'flag_task';

export interface UserDTO {
  id: ULID;
  email: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface WorkspaceSummaryDTO {
  id: ULID;
  name: string;
  role: 'owner' | 'member';
  createdAt: string;
  updatedAt: string;
  version: number;
}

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

export interface ProjectFieldDTO {
  id: ULID;
  projectId: ULID;
  name: string;
  fieldType: FieldType;
  isRequired: boolean;
  default: { kind: DefaultKind; value?: unknown };
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  version: number;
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

export interface FieldValueDTO {
  fieldId: ULID;
  kind: FieldValueKind;
  text?: string;
  number?: number;
  date?: string;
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

export interface ViewDTO {
  id: ULID;
  ownerUserId: ULID;
  scopeType: ScopeType;
  workspaceId?: ULID | null;
  name: string;
  viewType: ViewType;
  settings: unknown;
  createdAt: string;
  updatedAt: string;
  version: number;
}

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

export interface WorkflowStepDTO {
  id: ULID;
  actionType: WorkflowActionType;
  instructions: string;
}

export interface WorkflowRunDTO {
  id: ULID;
  workflowId: ULID;
  status: string;
  output: string;
  startedAt: string;
  completedAt: string;
}

export interface WorkflowDTO {
  id: ULID;
  ownerUserId: ULID;
  name: string;
  triggerType: WorkflowTriggerType;
  steps: WorkflowStepDTO[];
  createdAt: string;
  updatedAt: string;
  version: number;
  lastRun?: WorkflowRunDTO | null;
}

export interface ListWorkflowsResponse {
  items: WorkflowDTO[];
}

// ---- Task request / response types ----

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

export interface ListTasksResponse {
  items: TaskDTO[];
  nextCursor?: string | null;
}
