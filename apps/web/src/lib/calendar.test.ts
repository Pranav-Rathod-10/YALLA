import { expect, it } from 'vitest';

import { fromIsoDate, longDay, monthGrid, toIsoDate } from '@yalla/shared';

it('round-trips ISO dates without timezone drift', () => {
  expect(toIsoDate(new Date(2026, 10, 24))).toBe('2026-11-24');
  expect(toIsoDate(fromIsoDate('2026-12-01'))).toBe('2026-12-01');
});

it('builds Sunday-first weeks with padding', () => {
  const weeks = monthGrid(2026, 10); // November 2026 starts on a Sunday
  expect(weeks[0]![0]!.getDate()).toBe(1);
  expect(weeks.at(-1)!.filter(Boolean).at(-1)!.getDate()).toBe(30);
  expect(weeks.every((w) => w.length === 7)).toBe(true);
  const dec = monthGrid(2026, 11); // December 2026 starts on a Tuesday
  expect(dec[0]!.slice(0, 2)).toEqual([null, null]);
  expect(dec[0]![2]!.getDate()).toBe(1);
});

it('formats the long day', () => {
  expect(longDay(new Date(2026, 10, 24))).toBe('Tue, 24 Nov');
});
