import { Card, Text, Group, Badge, Tooltip } from '@mantine/core';
import { IconCalendar } from '@tabler/icons-react';
import type { TaskDTO } from '@/types';
import { getProjectById, getStatusById } from '@/utils/mockData';
import { formatRelativeDate, isOverdue } from '@/utils/dates';

interface TaskCardProps {
  task: TaskDTO;
  onClick?: (task: TaskDTO) => void;
  compact?: boolean;
}

export function TaskCard({ task, onClick, compact }: TaskCardProps) {
  const project = task.projectId ? getProjectById(task.projectId) : null;
  const status = task.statusId ? getStatusById(task.statusId) : null;
  const overdue = task.deadlineDate ? isOverdue(task.deadlineDate) : false;

  return (
    <Card
      shadow="xs"
      padding={compact ? 'xs' : 'sm'}
      radius="md"
      withBorder
      style={{ cursor: onClick ? 'pointer' : undefined }}
      onClick={() => onClick?.(task)}
    >
      <Text
        size={compact ? 'sm' : 'md'}
        fw={500}
        lineClamp={2}
        td={task.stage === 'DONE' ? 'line-through' : undefined}
        c={task.stage === 'DONE' ? 'dimmed' : undefined}
      >
        {task.title}
      </Text>

      {!compact && task.notes && (
        <Text size="xs" c="dimmed" lineClamp={1} mt={4}>
          {task.notes}
        </Text>
      )}

      <Group gap="xs" mt={compact ? 4 : 8} wrap="wrap">
        {project && (
          <Badge
            size="xs"
            variant="dot"
            color={project.color || 'gray'}
          >
            {project.name}
          </Badge>
        )}
        {status && (
          <Badge size="xs" variant="light" color={status.stage === 'DONE' ? 'green' : 'blue'}>
            {status.name}
          </Badge>
        )}
        {task.deadlineDate && (
          <Tooltip label={task.deadlineDate}>
            <Badge
              size="xs"
              variant="light"
              color={overdue ? 'red' : 'gray'}
              leftSection={<IconCalendar size={10} />}
            >
              {formatRelativeDate(task.deadlineDate)}
            </Badge>
          </Tooltip>
        )}
      </Group>
    </Card>
  );
}
