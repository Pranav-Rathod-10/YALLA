import { toIsoDate } from '@yalla/shared';

/** Today and the days after it. */
export function nextDays(count: number, today = new Date()) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return {
      date: toIsoDate(d),
      label: i === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' }),
      num: d.getDate(),
    };
  });
}
