import { useState } from 'react';
import {
  Stack,
  Title,
  Group,
  Select,
  Text,
  Badge,
  ScrollArea,
  Paper,
} from '@mantine/core';
import { TaskCard } from '@/components/common/TaskCard';
import {
  mockActiveTasks,
  mockDoneTasks,
  mockProjects,
  mockStatuses,
} from '@/utils/mockData';
import type { TaskDTO, ProjectStatusDTO } from '@/types';

export function BoardViewPage() {
  const [projectFilter, setProjectFilter] = useState<string>(
    mockProjects[0]?.id || ''
  );

  const projectStatuses = mockStatuses.filter(
    (s) => s.projectId === projectFilter
  );
  const allTasks = [...mockActiveTasks, ...mockDoneTasks];
  const projectTasks = allTasks.filter((t) => t.projectId === projectFilter);

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Board View</Title>
        <Select
          placeholder="Select project"
          data={mockProjects.map((p) => ({ value: p.id, label: p.name }))}
          value={projectFilter}
          onChange={(v) => v && setProjectFilter(v)}
          w={200}
        />
      </Group>

      <ScrollArea type="auto">
        <Group align="flex-start" wrap="nowrap" gap="md" style={{ minWidth: 'max-content' }}>
          {projectStatuses
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((status) => (
              <BoardColumn
                key={status.id}
                status={status}
                tasks={projectTasks.filter((t) => t.statusId === status.id)}
              />
            ))}
        </Group>
      </ScrollArea>
    </Stack>
  );
}

function BoardColumn({
  status,
  tasks,
}: {
  status: ProjectStatusDTO;
  tasks: TaskDTO[];
}) {
  const isDone = status.stage === 'DONE';

  return (
    <Paper
      w={300}
      mih={400}
      p="sm"
      radius="md"
      withBorder
      style={{ flexShrink: 0 }}
    >
      <Group justify="space-between" mb="sm">
        <Group gap="xs">
          <Badge
            size="sm"
            variant="light"
            color={isDone ? 'green' : 'blue'}
          >
            {status.name}
          </Badge>
          <Text size="xs" c="dimmed">
            {tasks.length}
          </Text>
        </Group>
      </Group>

      <Stack gap="xs">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} compact />
        ))}
        {tasks.length === 0 && (
          <Text size="sm" c="dimmed" ta="center" py="xl">
            No tasks
          </Text>
        )}
      </Stack>
    </Paper>
  );
}
