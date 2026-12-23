export type Meridiem = 'AM' | 'PM';

/** Minutes since midnight for a 12-hour clock time. */
export function toStartMin(hour12: number, minute: number, meridiem: Meridiem): number {
  return ((hour12 % 12) + (meridiem === 'PM' ? 12 : 0)) * 60 + minute;
}

/** Splits minutes since midnight into 12-hour clock parts. */
export function fromStartMin(startMin: number) {
  const h24 = Math.floor(startMin / 60) % 24;
  return {
    hour12: h24 % 12 === 0 ? 12 : h24 % 12,
    minute: startMin % 60,
    meridiem: (h24 >= 12 ? 'PM' : 'AM') as Meridiem,
  };
}

/** `6:00 PM` for minutes since midnight. */
export function clockText(startMin: number): string {
  const { hour12, minute, meridiem } = fromStartMin(((startMin % 1440) + 1440) % 1440);
  return `${hour12}:${String(minute).padStart(2, '0')} ${meridiem}`;
}

/** `{h}:{mm} {AM|PM} - {h}:{mm} {AM|PM}`, start plus window length, wrapping past midnight (spec 8.3). */
export function windowText(startMin: number, windowMin: number): string {
  return `${clockText(startMin)} - ${clockText(startMin + windowMin)}`;
}

/** `18:00:00`, the API's local time format for the window start. */
export function toHhMmSs(startMin: number): string {
  const h = Math.floor(startMin / 60);
  const m = startMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

/** Local `YYYY-MM-DD` and minutes since midnight of an instant in the given timezone. */
export function localParts(iso: string, timeZone: string): { date: string; startMin: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    startMin: Number(get('hour')) * 60 + Number(get('minute')),
  };
}
