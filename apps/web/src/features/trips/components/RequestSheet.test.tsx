import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { MAX_MESSAGE, RequestSheet } from './RequestSheet';

function setup(extra: Partial<Parameters<typeof RequestSheet>[0]> = {}) {
  const onSend = vi.fn();
  render(
    <RequestSheet
      open
      onOpenChange={() => {}}
      hostName="Meera N"
      destination="Gokarna"
      onSend={onSend}
      {...extra}
    />,
  );
  return { onSend, user: userEvent.setup() };
}

it('greets with the host first name and destination', () => {
  setup();
  expect(
    screen.getByText(/Interested in joining Meera’s trip to Gokarna\? If it is your first time/),
  ).toBeInTheDocument();
});

it('starts the counter at zero and counts as you type', async () => {
  const { user } = setup();
  expect(screen.getByText('0/1024 characters')).toBeInTheDocument();
  await user.type(screen.getByRole('textbox'), 'Hello');
  expect(screen.getByText('5/1024 characters')).toBeInTheDocument();
});

it('limits the message to 1024 characters', () => {
  setup();
  expect(screen.getByRole('textbox')).toHaveAttribute('maxlength', String(MAX_MESSAGE));
});

it('sends the trimmed message', async () => {
  const { user, onSend } = setup();
  await user.type(screen.getByRole('textbox'), '  Can I bring a bag?  ');
  await user.click(screen.getByRole('button', { name: 'Send Request' }));
  expect(onSend).toHaveBeenCalledWith('Can I bring a bag?');
});

it('sends null when the message is empty or blank', async () => {
  const { user, onSend } = setup();
  await user.type(screen.getByRole('textbox'), '   ');
  await user.click(screen.getByRole('button', { name: 'Send Request' }));
  expect(onSend).toHaveBeenCalledWith(null);
});

it('disables sending while a request is in flight', () => {
  setup({ busy: true });
  expect(screen.getByRole('button', { name: 'Send Request' })).toBeDisabled();
});
