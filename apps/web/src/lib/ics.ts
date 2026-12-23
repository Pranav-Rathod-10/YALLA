import type { TripDetailView } from '@/lib/api/types';

const stamp = (iso: string) =>
  new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const text = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** An iCalendar file for a trip's departure window; every calendar app can open it. */
export function tripToIcs(trip: TripDetailView, now = new Date().toISOString()): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yalla//Trips//EN',
    'BEGIN:VEVENT',
    `UID:${trip.id}@yalla`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(trip.departs_at)}`,
    `DTEND:${stamp(trip.window_ends_at)}`,
    `SUMMARY:${text(trip.title)}`,
    `LOCATION:${text(trip.pickup)}`,
    `DESCRIPTION:${text(`${trip.from_place.name} to ${trip.to_place.name}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

/** Hands a text file to the browser; phones offer to open it in the calendar app. */
export function downloadFile(name: string, type: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
