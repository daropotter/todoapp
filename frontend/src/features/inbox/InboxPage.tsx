import { useState } from 'react';
import {
  Stack,
  Title,
  Text,
  Card,
  Group,
  ActionIcon,
  Badge,
  Tooltip,
  Notification,
  Transition,
  Modal,
  Select,
  Button,
  TextInput,
} from '@mantine/core';
import {
  IconCheck,
  IconClock,
  IconX,
  IconArrowBack,
} from '@tabler/icons-react';
import type { TaskDTO } from '@/types';
import { mockInboxTasks, mockProjects, mockStatuses } from '@/utils/mockData';
import { formatTimeAgo } from '@/utils/dates';

export function InboxPage() {
  const [tasks, setTasks] = useState<TaskDTO[]>(mockInboxTasks);
  const [lastAction, setLastAction] = useState<{
    task: TaskDTO;
    action: string;
    index: number;
  } | null>(null);
  const [acceptModalTask, setAcceptModalTask] = useState<TaskDTO | null>(null);

  const handleAccept = (task: TaskDTO) => {
    setAcceptModalTask(task);
  };

  const confirmAccept = (task: TaskDTO, projectId: string) => {
    const idx = tasks.findIndex((t) => t.id === task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    setLastAction({ task, action: `Accepted to ${mockProjects.find(p => p.id === projectId)?.name}`, index: idx });
    setAcceptModalTask(null);
    setTimeout(() => setLastAction(null), 10000);
  };

  const handleSnooze = (task: TaskDTO) => {
    const idx = tasks.findIndex((t) => t.id === task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    setLastAction({ task, action: 'Snoozed until tomorrow', index: idx });
    setTimeout(() => setLastAction(null), 10000);
  };

  const handleReject = (task: TaskDTO) => {
    const idx = tasks.findIndex((t) => t.id === task.id);
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    setLastAction({ task, action: 'Rejected', index: idx });
    setTimeout(() => setLastAction(null), 10000);
  };

  const handleUndo = () => {
    if (!lastAction) return;
    const newTasks = [...tasks];
    newTasks.splice(lastAction.index, 0, lastAction.task);
    setTasks(newTasks);
    setLastAction(null);
  };

  return (
    <Stack>
      <Group justify="space-between">
        <Group>
          <Title order={2}>Inbox</Title>
          <Badge size="lg" variant="light" radius="xl">
            {tasks.length}
          </Badge>
        </Group>
      </Group>

      <Text size="sm" c="dimmed">
        Tasks waiting for your decision. Accept, snooze, or reject them.
      </Text>

      <Stack gap="xs">
        {tasks.map((task) => (
          <InboxItem
            key={task.id}
            task={task}
            onAccept={handleAccept}
            onSnooze={handleSnooze}
            onReject={handleReject}
          />
        ))}

        {tasks.length === 0 && (
          <Card withBorder padding="xl" radius="md">
            <Text ta="center" c="dimmed" size="lg">
              Inbox is empty. Nice work!
            </Text>
          </Card>
        )}
      </Stack>

      {/* Undo notification */}
      <Transition mounted={!!lastAction} transition="slide-up">
        {(styles) => (
          <Notification
            style={{
              ...styles,
              position: 'fixed',
              bottom: 24,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1000,
              minWidth: 350,
            }}
            withCloseButton={false}
            color="blue"
            radius="md"
          >
            <Group justify="space-between">
              <Text size="sm">{lastAction?.action}</Text>
              <Button
                variant="subtle"
                size="xs"
                leftSection={<IconArrowBack size={14} />}
                onClick={handleUndo}
              >
                Undo
              </Button>
            </Group>
          </Notification>
        )}
      </Transition>

      {/* Accept Modal */}
      <AcceptModal
        task={acceptModalTask}
        onClose={() => setAcceptModalTask(null)}
        onConfirm={confirmAccept}
      />
    </Stack>
  );
}

function InboxItem({
  task,
  onAccept,
  onSnooze,
  onReject,
}: {
  task: TaskDTO;
  onAccept: (task: TaskDTO) => void;
  onSnooze: (task: TaskDTO) => void;
  onReject: (task: TaskDTO) => void;
}) {
  const age = task.inboxEnteredAt ? formatTimeAgo(task.inboxEnteredAt) : '';

  return (
    <Card withBorder padding="sm" radius="md">
      <Group justify="space-between" wrap="nowrap">
        <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
          <Text fw={500} lineClamp={1}>
            {task.title}
          </Text>
          {task.notes && (
            <Text size="xs" c="dimmed" lineClamp={1}>
              {task.notes}
            </Text>
          )}
          <Text size="xs" c="dimmed">
            {age}
          </Text>
        </Stack>

        <Group gap="xs" wrap="nowrap">
          <Tooltip label="Accept">
            <ActionIcon
              variant="light"
              color="green"
              size="lg"
              onClick={(e) => {
                e.stopPropagation();
                onAccept(task);
              }}
            >
              <IconCheck size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Snooze until tomorrow">
            <ActionIcon
              variant="light"
              color="yellow"
              size="lg"
              onClick={(e) => {
                e.stopPropagation();
                onSnooze(task);
              }}
            >
              <IconClock size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Reject">
            <ActionIcon
              variant="light"
              color="red"
              size="lg"
              onClick={(e) => {
                e.stopPropagation();
                onReject(task);
              }}
            >
              <IconX size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>
    </Card>
  );
}

function AcceptModal({
  task,
  onClose,
  onConfirm,
}: {
  task: TaskDTO | null;
  onClose: () => void;
  onConfirm: (task: TaskDTO, projectId: string) => void;
}) {
  const [projectId, setProjectId] = useState<string | null>(null);
  const [statusId, setStatusId] = useState<string | null>(null);

  const projectStatuses = projectId
    ? mockStatuses.filter(
        (s) => s.projectId === projectId && s.stage === 'ACTIVE'
      )
    : [];

  return (
    <Modal
      opened={!!task}
      onClose={onClose}
      title="Accept Task"
      size="md"
    >
      {task && (
        <Stack>
          <Text fw={500}>{task.title}</Text>
          {task.notes && (
            <Text size="sm" c="dimmed">
              {task.notes}
            </Text>
          )}

          <Select
            label="Project"
            placeholder="Select project"
            required
            data={mockProjects.map((p) => ({
              value: p.id,
              label: p.name,
            }))}
            value={projectId}
            onChange={setProjectId}
          />

          {projectId && (
            <Select
              label="Status"
              placeholder="Default status"
              data={projectStatuses.map((s) => ({
                value: s.id,
                label: s.name,
              }))}
              value={statusId}
              onChange={setStatusId}
            />
          )}

          <TextInput
            label="Deadline"
            type="date"
            placeholder="Optional"
          />

          <Group justify="flex-end" mt="md">
            <Button variant="subtle" onClick={onClose}>
              Cancel
            </Button>
            <Button
              disabled={!projectId}
              onClick={() => projectId && onConfirm(task, projectId)}
            >
              Accept
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
