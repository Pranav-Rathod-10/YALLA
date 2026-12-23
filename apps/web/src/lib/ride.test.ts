import { expect, it } from 'vitest';

import { arrivalText, canStart, durationText } from '@yalla/shared';

// The owner's example: a 6:00 PM ride of 50 minutes (IST).
const six = Date.parse('2027-01-05T12:30:00Z');
const min = 60_000;
const trip = {
  departs_at: new Date(six).toISOString(),
  started_at: null as string | null,
  ride_minutes: 50 as number | null,
  timezone: 'Asia/Kolkata',
  status: 'open' as const,
};

it('counts from the booked time until it passes', () => {
  expect(arrivalText(trip, six - 60 * min)).toBe('Arrives about 6:50 PM');
  expect(arrivalText(trip, six)).toBe('Arrives about 6:50 PM');
});

it('moves with the clock when the ride is late', () => {
  expect(arrivalText(trip, six + 10 * min)).toBe('Arrives about 7:00 PM if you start now');
  expect(arrivalText(trip, six + 20 * min)).toBe('Arrives about 7:10 PM if you start now');
});

it('stays put once the ride has started', () => {
  const started = { ...trip, started_at: new Date(six + 10 * min).toISOString() };
  expect(arrivalText(started, six + 40 * min)).toBe('On the way, arrives about 7:00 PM');
  expect(arrivalText(started, six + 90 * min)).toBe('Expected there at 7:00 PM');
  expect(canStart(started, six + 40 * min)).toBe(false);
});

it('says nothing without a route, or long after a ride nobody started', () => {
  expect(arrivalText({ ...trip, ride_minutes: null }, six)).toBeNull();
  expect(arrivalText(trip, six + 7 * 60 * min)).toBeNull();
  expect(arrivalText({ ...trip, status: 'cancelled' as never }, six)).toBeNull();
});

it('offers Start ride from an hour before', () => {
  expect(canStart(trip, six - 61 * min)).toBe(false);
  expect(canStart(trip, six - 59 * min)).toBe(true);
  expect(canStart(trip, six + 10 * min)).toBe(true);
});

it('writes durations', () => {
  expect([50, 60, 145].map(durationText)).toEqual(['50 min', '1 h', '2 h 25 min']);
});

it('names the day when a night drive arrives on another one', () => {
  const night = {
    ...trip,
    departs_at: '2027-01-05T17:00:00Z', // 10:30 PM IST
    ride_minutes: 330,
  };
  expect(arrivalText(night, Date.parse('2027-01-05T12:00:00Z'))).toBe(
    'Arrives about 4:00 AM, Wed, 6 Jan',
  );
});
