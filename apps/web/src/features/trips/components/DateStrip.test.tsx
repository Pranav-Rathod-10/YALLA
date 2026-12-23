import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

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

it('shows the month label and starts with every day', () => {
  render(<DateStrip today={today} onChange={vi.fn()} />);
  expect(screen.getByText('NOV')).toBeInTheDocument();
  expect(screen.queryByRole('button', { pressed: true })).toBeNull();
});

it('picks a day, and clears it when tapped again', async () => {
  const onChange = vi.fn();
  const { rerender } = render(<DateStrip today={today} onChange={onChange} />);
  await userEvent.click(screen.getByRole('button', { name: 'Tue 24' }));
  expect(onChange).toHaveBeenLastCalledWith('2026-11-24');
  rerender(<DateStrip today={today} value="2026-11-24" onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Tue 24' })).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(screen.getByRole('button', { name: 'Tue 24' }));
  expect(onChange).toHaveBeenLastCalledWith(undefined);
});
