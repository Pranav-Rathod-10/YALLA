import { http, HttpResponse } from 'msw';

import type { TripListItem } from '@/lib/api/assumed/trips';

import { buildTrip, initialTrips, tripSeeds, type Seed } from '../data/trips';
import { users } from '../data/users';

const allUsers = Object.values(users);

/** Ids the signed-in mock user has saved. Reset between tests with `resetTripState`. */
const saved = new Set<string>();
export const resetTripState = () => saved.clear();

/**
 * Beyond the spec section 11 sample, one full trip hosted by the signed-in user so the
 * "You are hosting" label and "Trip full" chip have something to show.
 */
const ownTripSeed: Seed = {
  day: 3,
  startMin: 1020,
  title: 'Old Goa Heritage Drive',
  tag: 'Day trip',
  from: 'Panjim',
  to: 'Old Goa',
  ride: 'Cab (SUV)',
  cost: 250,
  going: 4,
  pickup: 'Panjim market',
  people: ['Pranav Rathod', 'Rohan S', 'Meera N', 'Kabir J'],
};

export const mockTrips = (): TripListItem[] =>
  [...initialTrips(), buildTrip(ownTripSeed, tripSeeds.length)]
    .map(({ traveller_ids, ...trip }) => ({
      ...trip,
      travellers: traveller_ids.map((id) => allUsers.find((u) => u.id === id)!),
      saved: saved.has(trip.id),
      is_host: trip.host.id === users.me.id,
    }))
    .sort((a, b) => a.departs_at.localeCompare(b.departs_at));

/** Minutes since local midnight in the trip's timezone (all mock trips are IST). */
export function startMinutes(iso: string): number {
  const ist = new Date(new Date(iso).getTime() + 330 * 60_000);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

const has = (haystack: string, needle: string | null) =>
  !needle || haystack.toLowerCase().includes(needle.trim().toLowerCase());

export const tripHandlers = [
  http.put('*/v1/trips/:id/save', ({ params }) => {
    saved.add(String(params.id));
    return new HttpResponse(null, { status: 204 });
  }),
  http.delete('*/v1/trips/:id/save', ({ params }) => {
    saved.delete(String(params.id));
    return new HttpResponse(null, { status: 204 });
  }),
  http.get('*/v1/trips', ({ request }) => {
    const q = new URL(request.url).searchParams;
    const timeMin = q.get('time_min');
    // Spec 7.3 filter rules: substring on from/to, within an hour of the chosen time, AND.
    const result = mockTrips().filter(
      (t) =>
        has(t.from_place.name, q.get('from')) &&
        has(t.to_place.name, q.get('to')) &&
        (timeMin === null || Math.abs(startMinutes(t.departs_at) - Number(timeMin)) <= 60),
    );
    return HttpResponse.json(result);
  }),
];
