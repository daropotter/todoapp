import {
  Stack,
  Title,
  Card,
  Text,
  TextInput,
  Select,
  NumberInput,
  Group,
  Button,
  Badge,
} from '@mantine/core';
import { mockUser, mockWorkspaces, mockProjects } from '@/utils/mockData';

export function SettingsPage() {
  return (
    <Stack>
      <Title order={2}>Settings</Title>

      <Card withBorder radius="md" padding="lg">
        <Text fw={600} size="lg" mb="md">
          Profile
        </Text>
        <Stack gap="sm">
          <TextInput
            label="Display name"
            defaultValue={mockUser.displayName}
          />
          <TextInput label="Email" defaultValue={mockUser.email} disabled />
          <Group justify="flex-end">
            <Button>Save profile</Button>
          </Group>
        </Stack>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Text fw={600} size="lg" mb="md">
          Preferences
        </Text>
        <Stack gap="sm">
          <Select
            label="Timezone"
            defaultValue="Europe/Warsaw"
            data={[
              'Europe/Warsaw',
              'Europe/London',
              'America/New_York',
              'America/Los_Angeles',
              'Asia/Tokyo',
              'UTC',
            ]}
          />
          <TextInput
            label="Default snooze time"
            defaultValue="09:00"
            type="time"
            description="When snoozed items reappear"
          />
          <NumberInput
            label="Inbox spoiled after (days)"
            defaultValue={30}
            min={1}
            max={365}
            description="Items older than this are marked as spoiled"
          />
          <Group justify="flex-end">
            <Button>Save preferences</Button>
          </Group>
        </Stack>
      </Card>

      <Card withBorder radius="md" padding="lg">
        <Text fw={600} size="lg" mb="md">
          Workspaces
        </Text>
        <Stack gap="xs">
          {mockWorkspaces.map((ws) => (
            <Group key={ws.id} justify="space-between">
              <Group>
                <Text size="sm" fw={500}>
                  {ws.name}
                </Text>
                <Badge size="xs" variant="light">
                  {ws.role}
                </Badge>
              </Group>
              <Text size="xs" c="dimmed">
                {mockProjects.filter((p) => p.workspaceId === ws.id).length}{' '}
                projects
              </Text>
            </Group>
          ))}
        </Stack>
      </Card>
    </Stack>
  );
}
