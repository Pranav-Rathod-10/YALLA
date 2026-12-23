import type { Schemas } from '@yalla/api-client';
import { localParts } from './departure';
import { formatDay } from './format';

type BoardMessage = Schemas['MessageOut'];

export type DayGroup = { date: string; messages: BoardMessage[] };

/** Splits messages into days (in the trip's timezone), keeping their order. */
export function groupByDay(messages: BoardMessage[], timeZone: string): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const message of messages) {
    const { date } = localParts(message.created_at, timeZone);
    const last = groups.at(-1);
    if (last?.date === date) last.messages.push(message);
    else groups.push({ date, messages: [message] });
  }
  return groups;
}

/** `Today`, `Yesterday` or `Sat, 22 Nov` for a `YYYY-MM-DD` day. */
export function dayLabel(date: string, timeZone: string, now: Date = new Date()): string {
  const today = localParts(now.toISOString(), timeZone).date;
  const yesterday = localParts(new Date(now.getTime() - 86_400_000).toISOString(), timeZone).date;
  if (date === today) return 'Today';
  if (date === yesterday) return 'Yesterday';
  return formatDay(`${date}T12:00:00Z`, 'UTC');
}
