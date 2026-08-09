import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { IconPlayerPlay, IconRobot, IconSparkles } from '@tabler/icons-react';
import { useAuth } from '@/features/auth/auth';
import type {
  ListWorkflowsResponse,
  WorkflowActionType,
  WorkflowDTO,
  WorkflowTriggerType,
} from '@/types';

type WorkflowDraft = {
  id?: string;
  name: string;
  triggerType: WorkflowTriggerType;
  actionType: WorkflowActionType;
  instructions: string;
  version?: number;
  lastRun?: WorkflowDTO['lastRun'];
};

const triggerOptions = [
  { value: 'manual', label: 'Manual run' },
  { value: 'new_lead', label: 'New lead arrives' },
  { value: 'daily_digest', label: 'Daily digest' },
  { value: 'project_delay', label: 'Project delay detected' },
] as const;

const actionOptions = [
  { value: 'draft_reply', label: 'Draft a reply' },
  { value: 'create_summary', label: 'Create a summary' },
  { value: 'flag_task', label: 'Flag a task for follow-up' },
] as const;

export function WorkflowBuilderPage() {
  const { user, authenticatedFetch } = useAuth();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>('new');
  const [draft, setDraft] = useState<WorkflowDraft>(emptyDraft());

  const workflowsQuery = useQuery({
    queryKey: ['workflows'],
    queryFn: async () => {
      const response = await authenticatedFetch('/workflows');
      return parseJson<ListWorkflowsResponse>(response);
    },
  });

  const workflows = useMemo(() => workflowsQuery.data?.items ?? [], [workflowsQuery.data]);
  const selectedWorkflow = useMemo(
    () => workflows.find((workflow) => workflow.id === selectedId),
    [workflows, selectedId],
  );

  useEffect(() => {
    if (selectedWorkflow) {
      setDraft(toDraft(selectedWorkflow));
      return;
    }
    if (selectedId === 'new') {
      setDraft(emptyDraft());
      return;
    }
    if (workflows.length > 0) {
      setSelectedId(workflows[0].id);
    } else {
      setSelectedId('new');
      setDraft(emptyDraft());
    }
  }, [selectedId, selectedWorkflow, workflows]);

  const saveMutation = useMutation({
    mutationFn: async (currentDraft: WorkflowDraft) => {
      const payload = {
        name: currentDraft.name,
        triggerType: currentDraft.triggerType,
        steps: [
          {
            actionType: currentDraft.actionType,
            instructions: currentDraft.instructions,
          },
        ],
      };

      const response = currentDraft.id
        ? await authenticatedFetch(`/workflows/${currentDraft.id}/`, {
            method: 'PATCH',
            body: JSON.stringify({
              ...payload,
              expectedVersion: currentDraft.version,
            }),
          })
        : await authenticatedFetch('/workflows', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      return parseJson<WorkflowDTO>(response);
    },
    onSuccess: async (workflow) => {
      setSelectedId(workflow.id);
      setDraft(toDraft(workflow));
      await queryClient.invalidateQueries({ queryKey: ['workflows'] });
      notifications.show({
        title: 'Workflow saved',
        message: `${workflow.name} is ready to run.`,
        color: 'green',
      });
    },
    onError: (error: Error) => {
      notifications.show({
        title: 'Save failed',
        message: error.message,
        color: 'red',
      });
    },
  });

  const runMutation = useMutation({
    mutationFn: async (workflowId: string) => {
      const response = await authenticatedFetch(`/workflows/${workflowId}/run`, {
        method: 'POST',
      });
      return parseJson<{ run: NonNullable<WorkflowDTO['lastRun']> }>(response);
    },
    onSuccess: async ({ run }) => {
      await queryClient.invalidateQueries({ queryKey: ['workflows'] });
      setDraft((current) => ({ ...current, lastRun: run }));
      notifications.show({
        title: 'Workflow completed',
        message: run.output,
        color: 'green',
      });
    },
    onError: (error: Error) => {
      notifications.show({
        title: 'Run failed',
        message: error.message,
        color: 'red',
      });
    },
  });

  return (
    <Stack>
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={2}>Workflow Builder</Title>
          <Text c="dimmed" mt={4}>
            Build one trigger + one action automation, save it, and run it end to end.
          </Text>
        </div>
        <Badge variant="light" color="violet" leftSection={<IconSparkles size={14} />}>
          {user?.displayName ?? 'Workspace'} MVP
        </Badge>
      </Group>

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Card withBorder radius="md" padding="lg">
          <Stack>
            <Group justify="space-between">
              <Text fw={600}>Builder</Text>
              <Button variant="subtle" onClick={() => setSelectedId('new')}>
                New workflow
              </Button>
            </Group>

            <TextInput
              label="Workflow name"
              placeholder="Qualify new leads"
              value={draft.name}
              onChange={(event) => setDraft((current) => ({ ...current, name: event.currentTarget.value }))}
            />

            <Select
              label="Trigger"
              data={triggerOptions as unknown as { value: string; label: string }[]}
              value={draft.triggerType}
              onChange={(value) => value && setDraft((current) => ({ ...current, triggerType: value as WorkflowTriggerType }))}
            />

            <Select
              label="Action step"
              data={actionOptions as unknown as { value: string; label: string }[]}
              value={draft.actionType}
              onChange={(value) => value && setDraft((current) => ({ ...current, actionType: value as WorkflowActionType }))}
            />

            <Textarea
              label="Instructions"
              placeholder="Draft a warm reply, summarize the lead, and flag any blockers."
              minRows={4}
              value={draft.instructions}
              onChange={(event) => setDraft((current) => ({ ...current, instructions: event.currentTarget.value }))}
            />

            <Group>
              <Button onClick={() => saveMutation.mutate(draft)} loading={saveMutation.isPending}>
                Save workflow
              </Button>
              <Button
                variant="light"
                leftSection={<IconPlayerPlay size={16} />}
                disabled={!draft.id}
                loading={runMutation.isPending}
                onClick={() => draft.id && runMutation.mutate(draft.id)}
              >
                Run now
              </Button>
            </Group>

            {draft.lastRun && (
              <Alert color="green" title="Last successful run">
                <Text size="sm">{draft.lastRun.output}</Text>
                <Text size="xs" c="dimmed" mt={6}>
                  Completed at {new Date(draft.lastRun.completedAt).toLocaleString()}
                </Text>
              </Alert>
            )}
          </Stack>
        </Card>

        <Card withBorder radius="md" padding="lg">
          <Stack>
            <Group justify="space-between">
              <Text fw={600}>Saved workflows</Text>
              <Badge variant="light">{workflows.length}</Badge>
            </Group>

            {workflowsQuery.isLoading && <Text c="dimmed">Loading workflows…</Text>}

            {workflows.length === 0 && !workflowsQuery.isLoading && (
              <Alert color="violet" title="No workflows yet" icon={<IconRobot size={16} />}>
                Save your first workflow to prove the MVP loop.
              </Alert>
            )}

            {workflows.map((workflow) => (
              <Card
                key={workflow.id}
                withBorder
                radius="md"
                padding="md"
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedId(workflow.id)}
              >
                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start">
                    <div>
                      <Text fw={600}>{workflow.name}</Text>
                      <Text size="sm" c="dimmed">
                        {labelForTrigger(workflow.triggerType)} {'->'} {labelForAction(workflow.steps[0]?.actionType)}
                      </Text>
                    </div>
                    {workflow.id === draft.id && <Badge color="blue">Editing</Badge>}
                  </Group>

                  <Text size="sm" lineClamp={2}>
                    {workflow.steps[0]?.instructions}
                  </Text>

                  {workflow.lastRun && (
                    <Text size="xs" c="dimmed">
                      Last run: {new Date(workflow.lastRun.completedAt).toLocaleString()}
                    </Text>
                  )}
                </Stack>
              </Card>
            ))}
          </Stack>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}

function emptyDraft(): WorkflowDraft {
  return {
    name: '',
    triggerType: 'manual',
    actionType: 'draft_reply',
    instructions: '',
  };
}

function toDraft(workflow: WorkflowDTO): WorkflowDraft {
  return {
    id: workflow.id,
    name: workflow.name,
    triggerType: workflow.triggerType,
    actionType: workflow.steps[0]?.actionType ?? 'draft_reply',
    instructions: workflow.steps[0]?.instructions ?? '',
    version: workflow.version,
    lastRun: workflow.lastRun ?? undefined,
  };
}

function labelForTrigger(triggerType?: WorkflowTriggerType) {
  return triggerOptions.find((option) => option.value === triggerType)?.label ?? 'Manual run';
}

function labelForAction(actionType?: WorkflowActionType) {
  return actionOptions.find((option) => option.value === actionType)?.label ?? 'Draft a reply';
}

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(payload?.error?.message ?? 'Request failed');
  }

  return response.json() as Promise<T>;
}
