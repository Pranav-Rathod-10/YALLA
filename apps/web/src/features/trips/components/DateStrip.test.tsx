import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { buildDays, DateStrip } from './DateStrip';

const today = new Date(2026, 10, 22); // Sun 22 Nov 2026

it('starts with Today then weekday names and day numbers', () => {
  const days = buildDays(today, 4);
  expect(days.map((d) => `${d.label} ${d.num}`)).toEqual([
    'Today 22',
    'Mon 23',
    'Tue 24',
    'Wed 25',
  ]);
});

it('rolls over month ends', () => {
  const days = buildDays(new Date(2026, 10, 29), 3);
  expect(days.map((d) => d.num)).toEqual([29, 30, 1]);
});

it('shows the month label and selects today by default', () => {
  render(<DateStrip today={today} />);
  expect(screen.getByText('NOV')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Today 22' })).toHaveAttribute('aria-pressed', 'true');
});

it('moves the selection when another day is tapped', async () => {
  render(<DateStrip today={today} />);
  await userEvent.click(screen.getByRole('button', { name: 'Tue 24' }));
  expect(screen.getByRole('button', { name: 'Tue 24' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Today 22' })).toHaveAttribute('aria-pressed', 'false');
});
