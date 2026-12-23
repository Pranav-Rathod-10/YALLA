const pad = (n: number) => String(n).padStart(2, '0');

/** Today and the days after it, as API dates with short labels. */
export function nextDays(count: number, today = new Date()): { value: string; label: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return {
      value: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      label:
        i === 0 ? 'Today' : `${d.toLocaleDateString('en-GB', { weekday: 'short' })} ${d.getDate()}`,
    };
  });
}

/** Minutes since midnight as the API's `HH:MM`. */
export const toClock = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** Minutes since midnight as `9:00 AM`. */
export const timeLabel = (min: number) =>
  `${Math.floor(min / 60) % 12 || 12}:${pad(min % 60)} ${min < 720 ? 'AM' : 'PM'}`;
