import { useState } from 'react';
import {
  Stack,
  Title,
  Table,
  Badge,
  Text,
  Select,
  Group,
  TextInput,
  Checkbox,
} from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import {
  mockActiveTasks,
  mockDoneTasks,
  mockProjects,
  getProjectById,
  getStatusById,
} from '@/utils/mockData';
import { formatRelativeDate, isOverdue } from '@/utils/dates';
import type { TaskDTO } from '@/types';

export function TableViewPage() {
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  let tasks: TaskDTO[] = [...mockActiveTasks];
  if (showDone) {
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

  return (
    <Stack>
      <Title order={2}>Table View</Title>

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
          data={mockProjects.map((p) => ({ value: p.id, label: p.name }))}
          value={projectFilter}
          onChange={setProjectFilter}
          w={180}
        />
        <Checkbox
          label="Show done"
          checked={showDone}
          onChange={(e) => setShowDone(e.currentTarget.checked)}
        />
      </Group>

      <Table.ScrollContainer minWidth={700}>
        <Table striped highlightOnHover withTableBorder withColumnBorders>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Title</Table.Th>
              <Table.Th w={120}>Project</Table.Th>
              <Table.Th w={120}>Status</Table.Th>
              <Table.Th w={100}>Deadline</Table.Th>
              <Table.Th w={80}>Stage</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {tasks.map((task) => {
              const project = task.projectId
                ? getProjectById(task.projectId)
                : null;
              const status = task.statusId
                ? getStatusById(task.statusId)
                : null;
              const overdue = task.deadlineDate
                ? isOverdue(task.deadlineDate)
                : false;

              return (
                <Table.Tr key={task.id}>
                  <Table.Td>
                    <Text
                      size="sm"
                      td={task.stage === 'DONE' ? 'line-through' : undefined}
                      c={task.stage === 'DONE' ? 'dimmed' : undefined}
                    >
                      {task.title}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {project && (
                      <Badge
                        size="xs"
                        variant="dot"
                        color={project.color || 'gray'}
                      >
                        {project.name}
                      </Badge>
                    )}
                  </Table.Td>
                  <Table.Td>
                    {status && (
                      <Badge
                        size="xs"
                        variant="light"
                        color={
                          status.stage === 'DONE' ? 'green' : 'blue'
                        }
                      >
                        {status.name}
                      </Badge>
                    )}
                  </Table.Td>
                  <Table.Td>
                    {task.deadlineDate && (
                      <Text size="xs" c={overdue ? 'red' : undefined}>
                        {formatRelativeDate(task.deadlineDate)}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Badge
                      size="xs"
                      variant="light"
                      color={
                        task.stage === 'DONE'
                          ? 'green'
                          : task.stage === 'INBOX'
                          ? 'yellow'
                          : 'blue'
                      }
                    >
                      {task.stage}
                    </Badge>
                  </Table.Td>
                </Table.Tr>
              );
            })}
            {tasks.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={5}>
                  <Text ta="center" c="dimmed" py="xl">
                    No tasks found
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Stack>
  );
}
