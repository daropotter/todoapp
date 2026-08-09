import type {
  UserDTO,
  WorkspaceSummaryDTO,
  ProjectDTO,
  ProjectStatusDTO,
  ProjectFieldDTO,
  FieldOptionDTO,
  TaskDTO,
} from '@/types';

const now = new Date().toISOString();
const yesterday = new Date(Date.now() - 86400000).toISOString();
const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();
const weekAgo = new Date(Date.now() - 604800000).toISOString();

export const mockUser: UserDTO = {
  id: '01JARQHX0000000000000001',
  email: 'daro@example.com',
  displayName: 'Daro',
  createdAt: weekAgo,
  updatedAt: now,
  version: 1,
};

export const mockWorkspaces: WorkspaceSummaryDTO[] = [
  {
    id: '01JARQHX0000000000000010',
    name: 'Personal',
    role: 'owner',
    createdAt: weekAgo,
    updatedAt: now,
    version: 1,
  },
];

export const mockProjects: ProjectDTO[] = [
  {
    id: '01JARQHX0000000000000020',
    workspaceId: '01JARQHX0000000000000010',
    name: 'Backend',
    color: '#3b82f6',
    createdAt: weekAgo,
    updatedAt: now,
    version: 1,
  },
  {
    id: '01JARQHX0000000000000021',
    workspaceId: '01JARQHX0000000000000010',
    name: 'Frontend',
    color: '#8b5cf6',
    createdAt: weekAgo,
    updatedAt: now,
    version: 1,
  },
  {
    id: '01JARQHX0000000000000022',
    workspaceId: '01JARQHX0000000000000010',
    name: 'DevOps',
    color: '#f59e0b',
    createdAt: weekAgo,
    updatedAt: now,
    version: 1,
  },
];

export const mockStatuses: ProjectStatusDTO[] = [
  { id: '01JARQHX0000000000000030', projectId: '01JARQHX0000000000000020', name: 'To Do', stage: 'ACTIVE', sortOrder: 0, isDefaultActive: true, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000031', projectId: '01JARQHX0000000000000020', name: 'In Progress', stage: 'ACTIVE', sortOrder: 10, isDefaultActive: false, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000032', projectId: '01JARQHX0000000000000020', name: 'In Review', stage: 'ACTIVE', sortOrder: 20, isDefaultActive: false, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000033', projectId: '01JARQHX0000000000000020', name: 'Done', stage: 'DONE', sortOrder: 0, isDefaultActive: false, createdAt: weekAgo, updatedAt: now, version: 1 },
  // Frontend project statuses
  { id: '01JARQHX0000000000000034', projectId: '01JARQHX0000000000000021', name: 'To Do', stage: 'ACTIVE', sortOrder: 0, isDefaultActive: true, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000035', projectId: '01JARQHX0000000000000021', name: 'In Progress', stage: 'ACTIVE', sortOrder: 10, isDefaultActive: false, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000036', projectId: '01JARQHX0000000000000021', name: 'Done', stage: 'DONE', sortOrder: 0, isDefaultActive: false, createdAt: weekAgo, updatedAt: now, version: 1 },
  // DevOps statuses
  { id: '01JARQHX0000000000000037', projectId: '01JARQHX0000000000000022', name: 'To Do', stage: 'ACTIVE', sortOrder: 0, isDefaultActive: true, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000038', projectId: '01JARQHX0000000000000022', name: 'In Progress', stage: 'ACTIVE', sortOrder: 10, isDefaultActive: false, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000039', projectId: '01JARQHX0000000000000022', name: 'Done', stage: 'DONE', sortOrder: 0, isDefaultActive: false, createdAt: weekAgo, updatedAt: now, version: 1 },
];

export const mockPriorityField: ProjectFieldDTO = {
  id: '01JARQHX0000000000000040',
  projectId: '01JARQHX0000000000000020',
  name: 'Priority',
  fieldType: 'select',
  isRequired: false,
  default: { kind: 'none' },
  sortOrder: 0,
  createdAt: weekAgo,
  updatedAt: now,
  version: 1,
};

export const mockPriorityOptions: FieldOptionDTO[] = [
  { id: '01JARQHX0000000000000050', fieldId: '01JARQHX0000000000000040', label: 'High', color: '#ef4444', sortOrder: 0, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000051', fieldId: '01JARQHX0000000000000040', label: 'Medium', color: '#f59e0b', sortOrder: 1, createdAt: weekAgo, updatedAt: now, version: 1 },
  { id: '01JARQHX0000000000000052', fieldId: '01JARQHX0000000000000040', label: 'Low', color: '#22c55e', sortOrder: 2, createdAt: weekAgo, updatedAt: now, version: 1 },
];

const today = new Date().toISOString().split('T')[0];
const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
const nextWeek = new Date(Date.now() + 604800000).toISOString().split('T')[0];

// INBOX tasks
export const mockInboxTasks: TaskDTO[] = [
  {
    id: '01JARQHX0000000000000100',
    workspaceId: '01JARQHX0000000000000010',
    stage: 'INBOX',
    title: 'Review pull request for auth module',
    notes: 'PR #42 needs review before merge',
    createdBy: '01JARQHX0000000000000001',
    createdAt: now,
    updatedAt: now,
    version: 1,
    inboxEnteredAt: now,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000101',
    workspaceId: '01JARQHX0000000000000010',
    stage: 'INBOX',
    title: 'Update database indexes for performance',
    createdBy: '01JARQHX0000000000000001',
    createdAt: yesterday,
    updatedAt: yesterday,
    version: 1,
    inboxEnteredAt: yesterday,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000102',
    workspaceId: '01JARQHX0000000000000010',
    stage: 'INBOX',
    title: 'Design new dashboard layout',
    notes: 'Mockups from design team are ready',
    createdBy: '01JARQHX0000000000000001',
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
    version: 1,
    inboxEnteredAt: twoDaysAgo,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000103',
    workspaceId: '01JARQHX0000000000000010',
    stage: 'INBOX',
    title: 'Set up monitoring alerts for production',
    createdBy: '01JARQHX0000000000000001',
    createdAt: weekAgo,
    updatedAt: weekAgo,
    version: 1,
    inboxEnteredAt: weekAgo,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000104',
    workspaceId: '01JARQHX0000000000000010',
    stage: 'INBOX',
    title: 'Write documentation for API endpoints',
    createdBy: '01JARQHX0000000000000001',
    createdAt: weekAgo,
    updatedAt: weekAgo,
    version: 1,
    inboxEnteredAt: weekAgo,
    inboxDisposition: 'NONE',
  },
];

// ACTIVE tasks
export const mockActiveTasks: TaskDTO[] = [
  {
    id: '01JARQHX0000000000000200',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000020',
    statusId: '01JARQHX0000000000000031', // In Progress
    stage: 'ACTIVE',
    title: 'Implement JWT authentication',
    notes: 'Use golang-jwt/jwt/v5 with refresh tokens in DB',
    createdBy: '01JARQHX0000000000000001',
    createdAt: twoDaysAgo,
    updatedAt: now,
    version: 3,
    deadlineDate: today,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000201',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000020',
    statusId: '01JARQHX0000000000000030', // To Do
    stage: 'ACTIVE',
    title: 'Set up sqlc code generation',
    createdBy: '01JARQHX0000000000000001',
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
    version: 1,
    deadlineDate: tomorrow,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000202',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000020',
    statusId: '01JARQHX0000000000000032', // In Review
    stage: 'ACTIVE',
    title: 'Create workspace CRUD endpoints',
    createdBy: '01JARQHX0000000000000001',
    createdAt: weekAgo,
    updatedAt: yesterday,
    version: 5,
    deadlineDate: today,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000203',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000021',
    statusId: '01JARQHX0000000000000035', // Frontend In Progress
    stage: 'ACTIVE',
    title: 'Build Inbox view component',
    notes: 'Use Mantine components for the list layout',
    createdBy: '01JARQHX0000000000000001',
    createdAt: yesterday,
    updatedAt: now,
    version: 2,
    deadlineDate: tomorrow,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000204',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000021',
    statusId: '01JARQHX0000000000000034', // Frontend To Do
    stage: 'ACTIVE',
    title: 'Implement Board view with drag and drop',
    createdBy: '01JARQHX0000000000000001',
    createdAt: yesterday,
    updatedAt: yesterday,
    version: 1,
    deadlineDate: nextWeek,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000205',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000021',
    statusId: '01JARQHX0000000000000034', // Frontend To Do
    stage: 'ACTIVE',
    title: 'Design Table view with inline editing',
    createdBy: '01JARQHX0000000000000001',
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
    version: 1,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000206',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000022',
    statusId: '01JARQHX0000000000000038', // DevOps In Progress
    stage: 'ACTIVE',
    title: 'Configure Docker Compose for dev',
    createdBy: '01JARQHX0000000000000001',
    createdAt: weekAgo,
    updatedAt: yesterday,
    version: 4,
    deadlineDate: today,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000207',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000022',
    statusId: '01JARQHX0000000000000037', // DevOps To Do
    stage: 'ACTIVE',
    title: 'Set up CI/CD pipeline',
    createdBy: '01JARQHX0000000000000001',
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
    version: 1,
    deadlineDate: nextWeek,
    inboxDisposition: 'NONE',
  },
];

// DONE tasks
export const mockDoneTasks: TaskDTO[] = [
  {
    id: '01JARQHX0000000000000300',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000020',
    statusId: '01JARQHX0000000000000033', // Done
    stage: 'DONE',
    title: 'Initialize Go project structure',
    createdBy: '01JARQHX0000000000000001',
    createdAt: weekAgo,
    updatedAt: twoDaysAgo,
    version: 3,
    doneAt: twoDaysAgo,
    inboxDisposition: 'NONE',
  },
  {
    id: '01JARQHX0000000000000301',
    workspaceId: '01JARQHX0000000000000010',
    projectId: '01JARQHX0000000000000021',
    statusId: '01JARQHX0000000000000036', // Frontend Done
    stage: 'DONE',
    title: 'Set up Vite with Mantine',
    createdBy: '01JARQHX0000000000000001',
    createdAt: weekAgo,
    updatedAt: twoDaysAgo,
    version: 2,
    doneAt: twoDaysAgo,
    inboxDisposition: 'NONE',
  },
];

export const mockAllTasks: TaskDTO[] = [
  ...mockInboxTasks,
  ...mockActiveTasks,
  ...mockDoneTasks,
];

// Helper functions
export function getProjectById(id: string): ProjectDTO | undefined {
  return mockProjects.find(p => p.id === id);
}

export function getStatusById(id: string): ProjectStatusDTO | undefined {
  return mockStatuses.find(s => s.id === id);
}

export function getStatusesForProject(projectId: string): ProjectStatusDTO[] {
  return mockStatuses.filter(s => s.projectId === projectId);
}

export function getTasksForProject(projectId: string): TaskDTO[] {
  return mockActiveTasks.filter(t => t.projectId === projectId);
}

export function getTasksByStatus(statusId: string): TaskDTO[] {
  return mockAllTasks.filter(t => t.statusId === statusId);
}
