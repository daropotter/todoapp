import { AppShell, Burger, Group, Text, useMantineColorScheme } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Outlet } from 'react-router-dom';
import { IconLogout, IconMoon, IconSun } from '@tabler/icons-react';
import { ActionIcon, Button, Stack } from '@mantine/core';
import { Sidebar } from './Sidebar';
import { useAuth } from '@/features/auth/auth';

interface AppLayoutProps {
  onNewTask?: () => void;
}

export function AppLayout({ onNewTask }: AppLayoutProps) {
  const [opened, { toggle }] = useDisclosure();
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const { user, logout } = useAuth();

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Text size="lg" fw={700} c="blue">
              Slopco
            </Text>
          </Group>
          <Group gap="xs">
            <Stack gap={0} align="flex-end">
              <Text size="sm" fw={600}>{user?.displayName}</Text>
              <Text size="xs" c="dimmed">{user?.email}</Text>
            </Stack>
            <ActionIcon
              variant="subtle"
              size="lg"
              onClick={toggleColorScheme}
              aria-label="Toggle color scheme"
            >
              {colorScheme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}
            </ActionIcon>
            <Button variant="subtle" leftSection={<IconLogout size={16} />} onClick={logout}>
              Log out
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar>
        <Sidebar onNavigate={() => opened && toggle()} onNewTask={onNewTask} />
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
