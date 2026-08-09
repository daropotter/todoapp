import { useState } from 'react';
import {
  Modal,
  Stack,
  TextInput,
  Textarea,
  Select,
  Group,
  Button,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useTasksApi } from '@/api/tasks';
import { mockProjects, mockStatuses } from '@/utils/mockData';
import type { CreateTaskRequest } from '@/types';
import { useQueryClient } from '@tanstack/react-query';

interface TaskCreateModalProps {
  opened: boolean;
  onClose: () => void;
}

export function TaskCreateModal({ opened, onClose }: TaskCreateModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [statusId, setStatusId] = useState<string | null>(null);
  const [deadlineDate, setDeadlineDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { createTask } = useTasksApi();
  const queryClient = useQueryClient();

  const projectStatuses = projectId
    ? mockStatuses.filter((s) => s.projectId === projectId && s.stage === 'ACTIVE')
    : [];

  const reset = () => {
    setTitle('');
    setNotes('');
    setProjectId(null);
    setStatusId(null);
    setDeadlineDate('');
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      notifications.show({ color: 'red', title: 'Validation', message: 'Title is required' });
      return;
    }
    setSubmitting(true);
    try {
      const req: CreateTaskRequest = {
        workspaceId: '01JARQHX0000000000000010',
        title: title.trim(),
        notes: notes.trim() || undefined,
        projectId: projectId || undefined,
        statusId: statusId || undefined,
        deadlineDate: deadlineDate || undefined,
      };
      await createTask(req);
      notifications.show({ color: 'green', title: 'Created', message: 'Task created successfully' });
      reset();
      onClose();
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    } catch (error) {
      notifications.show({
        color: 'red',
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to create task',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Create Task" size="md">
      <Stack>
        <TextInput
          label="Title"
          placeholder="What needs to be done?"
          required
          value={title}
          onChange={(e) => setTitle(e.currentTarget.value)}
        />

        <Textarea
          label="Notes"
          placeholder="Optional details..."
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
          minRows={2}
        />

        <Select
          label="Project"
          placeholder="No project (goes to Inbox)"
          clearable
          data={mockProjects.map((p) => ({ value: p.id, label: p.name }))}
          value={projectId}
          onChange={(val) => {
            setProjectId(val);
            setStatusId(null);
          }}
        />

        {projectId && (
          <Select
            label="Status"
            placeholder="Default status"
            clearable
            data={projectStatuses.map((s) => ({ value: s.id, label: s.name }))}
            value={statusId}
            onChange={setStatusId}
          />
        )}

        <TextInput
          label="Deadline"
          type="date"
          value={deadlineDate}
          onChange={(e) => setDeadlineDate(e.currentTarget.value)}
        />

        <Group justify="flex-end" mt="md">
          <Button variant="subtle" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} loading={submitting}>Create</Button>
        </Group>
      </Stack>
    </Modal>
  );
}
