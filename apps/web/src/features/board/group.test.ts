import { expect, it } from 'vitest';

import type { BoardMessage } from '@/lib/api/types';

import { dayLabel, groupByDay } from '@yalla/shared';

const msg = (id: string, created_at: string): BoardMessage => ({
  id,
  kind: 'message',
  sender: null,
  text: id,
  created_at,
  via_ai: false,
});

it('groups messages by local day and keeps their order', () => {
  // 18:00 UTC and 19:00 UTC are on different days in India (23:30 and 00:30).
  const groups = groupByDay(
    [
      msg('a', '2026-12-10T10:00:00Z'),
      msg('b', '2026-12-10T18:00:00Z'),
      msg('c', '2026-12-10T19:00:00Z'),
    ],
    'Asia/Kolkata',
  );
  expect(groups.map((g) => [g.date, g.messages.map((m) => m.id)])).toEqual([
    ['2026-12-10', ['a', 'b']],
    ['2026-12-11', ['c']],
  ]);
});

it('labels today, yesterday and older days', () => {
  const now = new Date('2026-12-13T08:00:00Z');
  expect(dayLabel('2026-12-13', 'Asia/Kolkata', now)).toBe('Today');
  expect(dayLabel('2026-12-12', 'Asia/Kolkata', now)).toBe('Yesterday');
  expect(dayLabel('2026-12-10', 'Asia/Kolkata', now)).toBe('Thu, 10 Dec');
});
