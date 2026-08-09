import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import { InboxPage } from './InboxPage';

describe('InboxPage', () => {
  it('renders the inbox heading and helper copy', () => {
    render(
      <MantineProvider>
        <InboxPage />
      </MantineProvider>
    );

    expect(screen.getByRole('heading', { name: 'Inbox' })).toBeInTheDocument();
    expect(screen.getByText('Tasks waiting for your decision. Accept, snooze, or reject them.')).toBeInTheDocument();
  });
});
