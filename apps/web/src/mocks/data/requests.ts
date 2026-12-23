import type { TripRequest } from '@yalla/api-client';

import { initialTrips } from './trips';
import { istInstant } from './time';
import { byName, users } from './users';

const trips = initialTrips();
const trip = (i: number) => trips[i]!;

const r = (
  id: number,
  tripIndex: number,
  requester: string,
  status: TripRequest['status'],
  day: number,
): TripRequest => ({
  id: `request-${id}`,
  trip_id: trip(tripIndex).id,
  trip_title: trip(tripIndex).title,
  host: trip(tripIndex).host,
  requester: byName(requester),
  message: null,
  status,
  created_at: istInstant(day, 540),
  decided_at: status === 'pending' ? null : istInstant(day, 600),
});

// Spec section 11 sentRequests (made by me) and receivedRequests (on my trips).
export const sentRequests: TripRequest[] = [
  r(0, 0, users.me.name, 'accepted', -2),
  r(1, 3, users.me.name, 'pending', -1),
  r(2, 2, users.me.name, 'declined', -3),
];

export const receivedRequests: TripRequest[] = [
  r(3, 1, 'Anna M', 'pending', -1),
  r(4, 1, 'Kevin J', 'pending', -1),
  r(5, 0, 'Daniel R', 'accepted', -2),
];
