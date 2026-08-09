import {
  Stack,
  Title,
  Text,
  Card,
  Group,
  Badge,
  ThemeIcon,
} from '@mantine/core';
import {
  IconAlertTriangle,
  IconSun,
  IconMoonStars,
  IconCalendarEvent,
  IconCalendar,
  IconCalendarOff,
} from '@tabler/icons-react';
import { TaskCard } from '@/components/common/TaskCard';
import { mockActiveTasks } from '@/utils/mockData';
import { getDeadlineBucket } from '@/utils/dates';
import type { TaskDTO } from '@/types';

const BUCKET_CONFIG: Record<
  string,
  { icon: typeof IconSun; color: string; label: string }
> = {
  Overdue: { icon: IconAlertTriangle, color: 'red', label: 'Overdue' },
  Today: { icon: IconSun, color: 'orange', label: 'Today' },
  Tomorrow: { icon: IconMoonStars, color: 'blue', label: 'Tomorrow' },
  'This Week': {
    icon: IconCalendarEvent,
    color: 'violet',
    label: 'This Week',
  },
  Later: { icon: IconCalendar, color: 'gray', label: 'Later' },
  'No date': { icon: IconCalendarOff, color: 'gray', label: 'No date' },
};

const BUCKET_ORDER = ['Overdue', 'Today', 'Tomorrow', 'This Week', 'Later', 'No date'];

export function ScheduleViewPage() {
  const tasks = mockActiveTasks;

  const grouped = tasks.reduce<Record<string, TaskDTO[]>>((acc, task) => {
    const bucket = getDeadlineBucket(task.deadlineDate);
    if (!acc[bucket]) acc[bucket] = [];
    acc[bucket].push(task);
    return acc;
  }, {});

  return (
    <Stack>
      <Title order={2}>Schedule</Title>
      <Text size="sm" c="dimmed">
        Tasks organized by deadline
      </Text>

      <Stack gap="md">
        {BUCKET_ORDER.map((bucket) => {
          const bucketTasks = grouped[bucket];
          if (!bucketTasks || bucketTasks.length === 0) return null;

          const config = BUCKET_CONFIG[bucket];
          const Icon = config.icon;

          return (
            <Card key={bucket} withBorder radius="md" padding="md">
              <Group mb="sm">
                <ThemeIcon variant="light" color={config.color} size="sm">
                  <Icon size={14} />
                </ThemeIcon>
                <Text fw={600} size="sm">
                  {config.label}
                </Text>
                <Badge size="sm" variant="light" color={config.color}>
                  {bucketTasks.length}
                </Badge>
              </Group>

              <Stack gap="xs">
                {bucketTasks.map((task) => (
                  <TaskCard key={task.id} task={task} compact />
                ))}
              </Stack>
            </Card>
          );
        })}
      </Stack>
    </Stack>
  );
}
