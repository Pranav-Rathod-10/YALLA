import { expect, it } from 'vitest';

import { formatCost, formatDay, formatTime, formatWindow, seatsBadge } from '@yalla/shared';

const TZ = 'Asia/Kolkata';
// 22 Nov 2026 00:30 UTC = 06:00 IST, a Sunday.
const start = '2026-11-22T00:30:00Z';
const end = '2026-11-22T01:00:00Z';

it('formats time and day in the trip timezone', () => {
  expect(formatTime(start, TZ)).toBe('6:00 AM');
  expect(formatDay(start, TZ)).toBe('Sun, 22 Nov');
});

it('uses the timezone, not the machine, for the day', () => {
  // 20:00 UTC on the 21st is already the 22nd in IST.
  expect(formatDay('2026-11-21T20:00:00Z', TZ)).toBe('Sun, 22 Nov');
  expect(formatDay('2026-11-21T20:00:00Z', 'UTC')).toBe('Sat, 21 Nov');
});

it('formats the window line', () => {
  expect(formatWindow(start, end, TZ)).toBe('Sun, 22 Nov · 6:00 AM - 6:30 AM');
});

it('shows a badge only for one or two seats left', () => {
  expect(seatsBadge(1)).toBe('Only 1 seat');
  expect(seatsBadge(2)).toBe('2 seats left');
  expect(seatsBadge(3)).toBeNull();
  expect(seatsBadge(0)).toBeNull();
});

it('formats cost with or without an amount', () => {
  expect(formatCost(900, true)).toBe('₹900 / person');
  expect(formatCost(1800, true)).toBe('₹1,800 / person');
  expect(formatCost(null, true)).toBe('Cost shared');
});

it('formats when something happened relative to now', async () => {
  const { formatWhen } = await import('@yalla/shared');
  const now = new Date(2026, 10, 22, 15, 0);
  expect(formatWhen(new Date(2026, 10, 22, 9, 0).toISOString(), now)).toBe('Today, 9:00 AM');
  expect(formatWhen(new Date(2026, 10, 21, 18, 30).toISOString(), now)).toBe('Yesterday, 6:30 PM');
  expect(formatWhen(new Date(2026, 10, 18, 9, 0).toISOString(), now)).toBe('18 Nov, 9:00 AM');
});
