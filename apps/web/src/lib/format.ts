/** `6:00 AM` in the given timezone (newer ICU puts a narrow no-break space before AM/PM). */
export function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  })
    .format(new Date(iso))
    .replace(/\s/g, ' ');
}

/** `Sat, 22 Nov` in the given timezone. */
export function formatDay(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone,
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('weekday')}, ${get('day')} ${get('month')}`;
}

/** `Sat, 22 Nov · 6:00 AM - 6:30 AM` (spec 7.3). */
export function formatWindow(startIso: string, endIso: string, timeZone: string): string {
  return `${formatDay(startIso, timeZone)} · ${formatTime(startIso, timeZone)} - ${formatTime(endIso, timeZone)}`;
}

/** Amber badge text for low seat counts, otherwise nothing (spec 7.3). */
export function seatsBadge(seatsLeft: number): string | null {
  if (seatsLeft === 1) return 'Only 1 seat';
  if (seatsLeft === 2) return '2 seats left';
  return null;
}

/** `₹900 / person`, or plain text when no amount is set. */
/** `Cab`, or `Own car · White Swift` so riders know it is the host's. */
export function vehicleText(trip: { ride_type: 'cab' | 'own_car'; vehicle: string }): string {
  if (trip.ride_type === 'cab' || trip.vehicle === 'Own car') return trip.vehicle;
  return `Own car · ${trip.vehicle}`;
}

export function formatCost(amount: number | null, shared: boolean): string {
  if (amount === 0) return 'Free';
  if (amount !== null) return `₹${amount.toLocaleString('en-IN')} / person`;
  return shared ? 'Cost shared' : 'Cost to be agreed';
}

/** `Today, 9:00 AM`, `Yesterday, 9:00 AM`, or `18 Nov, 9:00 AM` (local time of the device). */
export function formatWhen(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const dayStart = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((dayStart(now) - dayStart(d)) / 86_400_000);
  const time = d
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    .replace(/\s/g, ' ');
  if (diffDays === 0) return `Today, ${time}`;
  if (diffDays === 1) return `Yesterday, ${time}`;
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `${day}, ${time}`;
}

const ordinal = (n: number) => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
};

/** `Today`, `Yesterday` or `18th November`, for the grey date line of Alerts (spec 7.8). */
export function formatAlertDate(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  const dayStart = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((dayStart(now) - dayStart(d)) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  const month = d.toLocaleDateString('en-GB', { month: 'long' });
  return `${ordinal(d.getDate())} ${month}`;
}
