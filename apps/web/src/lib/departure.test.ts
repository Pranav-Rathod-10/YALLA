import { expect, it } from 'vitest';

import { clockText, fromStartMin, toStartMin, windowText } from './departure';

it('converts 12-hour times to minutes since midnight', () => {
  expect(toStartMin(12, 0, 'AM')).toBe(0);
  expect(toStartMin(6, 0, 'AM')).toBe(360);
  expect(toStartMin(12, 0, 'PM')).toBe(720);
  expect(toStartMin(6, 30, 'PM')).toBe(1110);
  expect(toStartMin(11, 55, 'PM')).toBe(1435);
});

it('round-trips through fromStartMin', () => {
  for (const m of [0, 5, 360, 720, 1110, 1435]) {
    const p = fromStartMin(m);
    expect(toStartMin(p.hour12, p.minute, p.meridiem)).toBe(m);
  }
});

it('formats clock text', () => {
  expect(clockText(0)).toBe('12:00 AM');
  expect(clockText(725)).toBe('12:05 PM');
  expect(clockText(1080)).toBe('6:00 PM');
});

it('builds the window text and wraps past midnight', () => {
  expect(windowText(1080, 30)).toBe('6:00 PM - 6:30 PM');
  expect(windowText(1080, 15)).toBe('6:00 PM - 6:15 PM');
  expect(windowText(1425, 30)).toBe('11:45 PM - 12:15 AM');
});

it('formats the API time string', async () => {
  const { toHhMmSs } = await import('./departure');
  expect(toHhMmSs(0)).toBe('00:00:00');
  expect(toHhMmSs(1080)).toBe('18:00:00');
  expect(toHhMmSs(1435)).toBe('23:55:00');
});
