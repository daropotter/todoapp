import { useState } from 'react';
import {
  Stack,
  Title,
  Group,
  Select,
  TextInput,
  SegmentedControl,
  Accordion,
  Text,
  Badge,
  Card,
} from '@mantine/core';
import { IconSearch, IconFilter } from '@tabler/icons-react';
import { TaskCard } from '@/components/common/TaskCard';
import {
  mockActiveTasks,
  mockDoneTasks,
  mockProjects,
} from '@/utils/mockData';
import type { TaskDTO } from '@/types';

export function ListViewPage() {
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [showDone, setShowDone] = useState<string>('hide');

  let tasks: TaskDTO[] = [...mockActiveTasks];
  if (showDone === 'show') {
    tasks = [...tasks, ...mockDoneTasks];
  }

  if (projectFilter) {
    tasks = tasks.filter((t) => t.projectId === projectFilter);
  }

  if (search) {
    const q = search.toLowerCase();
    tasks = tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.notes?.toLowerCase().includes(q)
    );
  }

  // Group by project
  const grouped = tasks.reduce<Record<string, TaskDTO[]>>((acc, task) => {
    const key = task.projectId || 'unassigned';
    if (!acc[key]) acc[key] = [];
    acc[key].push(task);
    return acc;
  }, {});

  return (
    <Stack>
      <Title order={2}>List View</Title>

      <Group>
        <TextInput
          placeholder="Search tasks..."
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          style={{ flex: 1, maxWidth: 300 }}
        />
        <Select
          placeholder="All projects"
          clearable
          leftSection={<IconFilter size={16} />}
          data={mockProjects.map((p) => ({ value: p.id, label: p.name }))}
          value={projectFilter}
          onChange={setProjectFilter}
          w={180}
        />
        <SegmentedControl
          value={showDone}
          onChange={setShowDone}
          data={[
            { label: 'Hide done', value: 'hide' },
            { label: 'Show done', value: 'show' },
          ]}
          size="xs"
        />
      </Group>

      {Object.keys(grouped).length === 0 ? (
        <Card withBorder padding="xl" radius="md">
          <Text ta="center" c="dimmed">
            No tasks found
          </Text>
        </Card>
      ) : (
        <Accordion multiple defaultValue={Object.keys(grouped)} variant="separated">
          {Object.entries(grouped).map(([projectId, projectTasks]) => {
            const project = mockProjects.find((p) => p.id === projectId);
            return (
              <Accordion.Item key={projectId} value={projectId}>
                <Accordion.Control>
                  <Group>
                    <Badge
                      size="sm"
                      variant="dot"
                      color={project?.color || 'gray'}
                    >
                      {project?.name || 'Unassigned'}
                    </Badge>
                    <Text size="sm" c="dimmed">
                      {projectTasks.length} tasks
                    </Text>
                  </Group>
                </Accordion.Control>
                <Accordion.Panel>
                  <Stack gap="xs">
                    {projectTasks.map((task) => (
                      <TaskCard key={task.id} task={task} />
                    ))}
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            );
          })}
        </Accordion>
      )}
    </Stack>
  );
}
