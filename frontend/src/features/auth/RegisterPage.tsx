import {
  Container,
  Paper,
  Title,
  Text,
  TextInput,
  PasswordInput,
  Button,
  Stack,
  Anchor,
  Divider,
  Center,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconBrandGoogle } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './auth';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register, user } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/workflows', { replace: true });
    }
  }, [navigate, user]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register({ displayName, email, password });
      navigate('/workflows');
    } catch (error) {
      notifications.show({
        color: 'red',
        title: 'Sign up failed',
        message: error instanceof Error ? error.message : 'Unable to create account',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Center mih="100vh" bg="var(--mantine-color-gray-0)">
      <Container size={420} w="100%">
        <Title ta="center" fw={700}>
          Create an account
        </Title>
        <Text c="dimmed" size="sm" ta="center" mt={5}>
          Already have an account?{' '}
          <Anchor component={Link} to="/login" size="sm">
            Sign in
          </Anchor>
        </Text>

        <Paper withBorder shadow="md" p={30} mt={30} radius="md">
          <form onSubmit={handleRegister}>
            <Stack>
              <TextInput
                label="Display name"
                placeholder="Your name"
                required
                value={displayName}
                onChange={(event) => setDisplayName(event.currentTarget.value)}
              />
              <TextInput
                label="Email"
                placeholder="you@email.com"
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.currentTarget.value)}
              />
              <PasswordInput
                label="Password"
                placeholder="Min. 8 characters"
                required
                value={password}
                onChange={(event) => setPassword(event.currentTarget.value)}
              />
              <Button type="submit" fullWidth loading={submitting}>
                Create account
              </Button>
            </Stack>
          </form>

          <Divider label="Or continue with" labelPosition="center" my="lg" />

          <Button
            variant="outline"
            fullWidth
            leftSection={<IconBrandGoogle size={18} />}
            disabled
          >
            Google coming soon
          </Button>
        </Paper>
      </Container>
    </Center>
  );
}
