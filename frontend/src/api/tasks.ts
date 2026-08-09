import { useMemo } from 'react';
import type { TaskDTO, CreateTaskRequest, CreateTaskResponse, PatchTaskRequest, FieldValueDTO } from '@/types';
import { useAuth } from '@/features/auth/auth';

async function toJSON<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(payload?.error?.message ?? `Request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export function useTasksApi() {
  const { authenticatedFetch } = useAuth();

  return useMemo(() => ({
    createTask: async (req: CreateTaskRequest): Promise<CreateTaskResponse> => {
      const res = await authenticatedFetch('/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      return toJSON<CreateTaskResponse>(res);
    },

    listTasks: async (params?: { workspaceId?: string; stage?: string; projectId?: string }): Promise<TaskDTO[]> => {
      const query = new URLSearchParams();
      if (params?.workspaceId) query.set('workspaceId', params.workspaceId);
      if (params?.stage) query.set('stage', params.stage);
      if (params?.projectId) query.set('projectId', params.projectId);
      const qs = query.toString();
      const res = await authenticatedFetch(`/tasks${qs ? '?' + qs : ''}`);
      const data = await toJSON<{ items: TaskDTO[] }>(res);
      return data.items;
    },

    getTask: async (taskId: string): Promise<TaskDTO> => {
      const res = await authenticatedFetch(`/tasks/${taskId}`);
      return toJSON<TaskDTO>(res);
    },

    updateTask: async (taskId: string, req: PatchTaskRequest): Promise<TaskDTO> => {
      const res = await authenticatedFetch(`/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      return toJSON<TaskDTO>(res);
    },

    deleteTask: async (taskId: string): Promise<void> => {
      const res = await authenticatedFetch(`/tasks/${taskId}`, { method: 'DELETE' });
      if (!res.ok) {
        const payload = await res.json().catch(() => null) as { error?: { message?: string } } | null;
        throw new Error(payload?.error?.message ?? `Delete failed: ${res.status}`);
      }
    },

    getTaskFields: async (taskId: string): Promise<FieldValueDTO[]> => {
      const res = await authenticatedFetch(`/tasks/${taskId}/fields`);
      const data = await toJSON<{ items: FieldValueDTO[] }>(res);
      return data.items;
    },

    putTaskFields: async (taskId: string, items: FieldValueDTO[]): Promise<FieldValueDTO[]> => {
      const res = await authenticatedFetch(`/tasks/${taskId}/fields`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      const data = await toJSON<{ items: FieldValueDTO[] }>(res);
      return data.items;
    },
  }), [authenticatedFetch]);
}
