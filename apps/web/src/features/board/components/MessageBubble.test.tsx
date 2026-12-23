import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { users } from '@/mocks/data/users';

import { MessageBubble } from './MessageBubble';

const message = {
  id: 'm',
  kind: 'message' as const,
  sender: users.dev,
  text: 'On my way',
  created_at: '2027-01-05T12:30:00Z',
};

it('labels messages an AI assistant sent, and only those', () => {
  const { rerender } = render(
    <MessageBubble message={{ ...message, via_ai: true }} mine={false} timeZone="Asia/Kolkata" />,
  );
  expect(screen.getByText('Sent with AI · 6:00 PM')).toBeInTheDocument();
  rerender(<MessageBubble message={{ ...message, via_ai: false }} mine timeZone="Asia/Kolkata" />);
  expect(screen.getByText('6:00 PM')).toBeInTheDocument();
});
