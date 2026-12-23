import type { TripListItem } from '@/lib/api/types';

import { formatDay, formatTime } from './format';

type RideTrip = Pick<
  TripListItem,
  'departs_at' | 'started_at' | 'ride_minutes' | 'timezone' | 'status'
>;

const MINUTE = 60_000;
/** Nobody is still about to leave this long after the booked time, so stop guessing. */
const GIVE_UP_AFTER = 6 * 60 * MINUTE;
/** Matches the API's `start_early_minutes`. */
const START_EARLY = 60 * MINUTE;

const isLive = (trip: RideTrip) => trip.status === 'open' || trip.status === 'full';

/** `50 min` or `2 h 25 min`. */
export function durationText(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? `${h} h` : '', m || !h ? `${m} min` : ''].filter(Boolean).join(' ');
}

/**
 * When the ride arrives. Counted from the booked time; once that has passed without the host
 * starting the ride, from now; and from the real start after that.
 */
export function arrivalText(trip: RideTrip, now: number): string | null {
  if (trip.ride_minutes == null || !isLive(trip)) return null;
  const at = (start: number) => {
    const iso = new Date(start + trip.ride_minutes! * MINUTE).toISOString();
    const time = formatTime(iso, trip.timezone);
    // A night drive ends on another day, so say which one.
    const day = formatDay(iso, trip.timezone);
    return day === formatDay(new Date(start).toISOString(), trip.timezone)
      ? time
      : `${time}, ${day}`;
  };
  if (trip.started_at) {
    const started = Date.parse(trip.started_at);
    const there = now > started + trip.ride_minutes * MINUTE;
    return there ? `Expected there at ${at(started)}` : `On the way, arrives about ${at(started)}`;
  }
  const booked = Date.parse(trip.departs_at);
  if (now <= booked) return `Arrives about ${at(booked)}`;
  if (now > booked + GIVE_UP_AFTER) return null;
  return `Arrives about ${at(now)} if you start now`;
}

/** Whether to offer Start ride to the host or co-host. */
export function canStart(trip: RideTrip, now: number): boolean {
  const booked = Date.parse(trip.departs_at);
  return (
    isLive(trip) && !trip.started_at && now >= booked - START_EARLY && now <= booked + GIVE_UP_AFTER
  );
}
