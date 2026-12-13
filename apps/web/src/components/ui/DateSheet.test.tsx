import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { DateSheet } from './DateSheet';

const today = new Date(2026, 10, 22); // Sun 22 Nov 2026

function setup(value: string | null = null) {
  const onDone = vi.fn();
  render(<DateSheet open onOpenChange={() => {}} value={value} today={today} onDone={onDone} />);
  return { onDone, user: userEvent.setup() };
}

it('disables past days and allows today and later', () => {
  setup();
  expect(screen.getByRole('button', { name: 'Sat, 21 Nov' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Sun, 22 Nov' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Mon, 23 Nov' })).toBeEnabled();
});

it('marks today with a ring and keeps Done disabled until a day is picked', () => {
  setup();
  expect(screen.getByRole('button', { name: 'Sun, 22 Nov' }).className).toContain('ring-2');
  expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
  expect(screen.getByText('Pick a day')).toBeInTheDocument();
});

it('shows the selected day and returns it on Done', async () => {
  const { user, onDone } = setup();
  await user.click(screen.getByRole('button', { name: 'Tue, 24 Nov' }));
  expect(screen.getByText('Selected: Tue, 24 Nov')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Done' }));
  expect(onDone).toHaveBeenCalledWith('2026-11-24');
});

it('moves between months but not before the current one', async () => {
  const { user } = setup();
  expect(screen.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Next month' }));
  expect(screen.getByText('December 2026')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tue, 1 Dec' })).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'Previous month' }));
  expect(screen.getByText('November 2026')).toBeInTheDocument();
});

it('opens on the month of an existing value', () => {
  setup('2026-12-24');
  expect(screen.getByText('December 2026')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Thu, 24 Dec' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

it('groups the days without claiming an incomplete grid structure', () => {
  setup();
  expect(screen.getByRole('group', { name: 'November 2026' })).toBeInTheDocument();
  expect(screen.queryByRole('grid')).not.toBeInTheDocument();
});
