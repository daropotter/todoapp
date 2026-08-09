import {
  NavLink,
  Stack,
  Text,
  Divider,
  ScrollArea,
  Badge,
  Group,
  ThemeIcon,
  Button,
} from '@mantine/core';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  IconInbox,
  IconList,
  IconLayoutKanban,
  IconCalendar,
  IconTable,
  IconSettings,
  IconFolder,
  IconBolt,
  IconPlus,
} from '@tabler/icons-react';
import { mockProjects, mockInboxTasks } from '@/utils/mockData';

interface SidebarProps {
  onNavigate?: () => void;
  onNewTask?: () => void;
}

export function Sidebar({ onNavigate, onNewTask }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleNav = (path: string) => {
    navigate(path);
    onNavigate?.();
  };

  const inboxCount = mockInboxTasks.length;

  const viewLinks = [
    { label: 'Automations', icon: IconBolt, path: '/workflows' },
    {
      label: 'Inbox',
      icon: IconInbox,
      path: '/inbox',
      badge: inboxCount > 0 ? inboxCount : undefined,
    },
    { label: 'List', icon: IconList, path: '/list' },
    { label: 'Board', icon: IconLayoutKanban, path: '/board' },
    { label: 'Schedule', icon: IconCalendar, path: '/schedule' },
    { label: 'Table', icon: IconTable, path: '/table' },
  ];

  return (
    <ScrollArea h="100%" type="auto">
      <Stack gap={0} p="xs">
        <Button
          leftSection={<IconPlus size={16} />}
          variant="filled"
          fullWidth
          radius="md"
          mb="sm"
          onClick={() => onNewTask?.()}
        >
          New Task
        </Button>

        <Text size="xs" fw={600} c="dimmed" tt="uppercase" px="sm" py="xs">
          Views
        </Text>

        {viewLinks.map((link) => (
          <NavLink
            key={link.path}
            active={location.pathname === link.path}
            label={
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm">{link.label}</Text>
                {link.badge && (
                  <Badge size="sm" variant="filled" radius="xl">
                    {link.badge}
                  </Badge>
                )}
              </Group>
            }
            leftSection={<link.icon size={18} stroke={1.5} />}
            onClick={() => handleNav(link.path)}
            variant="light"
            style={{ borderRadius: 'var(--mantine-radius-md)' }}
          />
        ))}

        <Divider my="sm" />

        <Text size="xs" fw={600} c="dimmed" tt="uppercase" px="sm" py="xs">
          Projects
        </Text>

        {mockProjects.map((project) => (
          <NavLink
            key={project.id}
            label={<Text size="sm">{project.name}</Text>}
            leftSection={
              <ThemeIcon
                size="xs"
                variant="filled"
                radius="xl"
                style={{ backgroundColor: project.color || '#868e96' }}
              >
                <IconFolder size={10} />
              </ThemeIcon>
            }
            onClick={() => handleNav(`/list?project=${project.id}`)}
            variant="light"
            style={{ borderRadius: 'var(--mantine-radius-md)' }}
          />
        ))}

        <Divider my="sm" />

        <NavLink
          active={location.pathname === '/settings'}
          label={<Text size="sm">Settings</Text>}
          leftSection={<IconSettings size={18} stroke={1.5} />}
          onClick={() => handleNav('/settings')}
          variant="light"
          style={{ borderRadius: 'var(--mantine-radius-md)' }}
        />
      </Stack>
    </ScrollArea>
  );
}
