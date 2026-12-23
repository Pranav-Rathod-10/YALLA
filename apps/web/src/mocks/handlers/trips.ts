import { localParts } from '@yalla/shared';
import type { Place, Schemas } from '@yalla/api-client';
import { http, HttpResponse } from 'msw';

import type { TripPatch } from '@/lib/api/types';
import type { TripListItem } from '@/lib/api/types';

import { places } from '../data/places';
import type { TripDetailView } from '@/lib/api/types';
import { sentStore } from './requests';
import { completedTripSeed, fullOwnTripSeed, managedTripSeed } from '../data/own-trips';
import { buildTrip, initialTrips, tripSeeds } from '../data/trips';
import { acceptedLive, overrides, resetMockState } from '../state';
import { users } from '../data/users';

const allUsers = Object.values(users);

/** Ids the signed-in mock user has saved. Reset between tests with `resetTripState`. */
const saved = new Set<string>();
const created: TripListItem[] = [];
export const resetTripState = () => {
  saved.clear();
  created.length = 0;
  resetMockState();
};

const byIds = (ids: string[]) => places.filter((p) => ids.includes(p.id));

/** Trip made from a `POST /v1/trips` body, hosted by the signed-in mock user. */
function tripFromBody(body: Schemas['TripCreate']): TripListItem {
  const from = places.find((p) => p.id === body.from_place_id)!;
  const to = places.find((p) => p.id === body.to_place_id)!;
  const [h, m] = body.window_start.split(':').map(Number) as [number, number];
  const [y, mo, d] = body.depart_date.split('-').map(Number) as [number, number, number];
  // The window start is local time at the pickup (IST for every mock place).
  const departs = new Date(Date.UTC(y, mo - 1, d, h, m) - 330 * 60_000);
  const ends = new Date(departs.getTime() + body.window_minutes * 60_000);
  return {
    id: `trip-new-${created.length + 1}`,
    ride_type: body.ride_type,
    title: body.title ?? `Trip to ${to.name}`,
    tag: body.ride_type === 'own_car' ? 'Own car' : 'Cab trip',
    host: users.me,
    from_place: from,
    to_place: to,
    pickup: body.pickup ?? from.name,
    checkpoints: byIds(body.checkpoint_ids),
    drive_minutes: 45,
    ride_minutes: 60,
    distance_km: 32.4,
    route_polyline: null,
    started_at: null,
    arrives_at: new Date(departs.getTime() + 60 * 60_000).toISOString(),
    departs_at: departs.toISOString(),
    window_minutes: body.window_minutes,
    window_ends_at: ends.toISOString(),
    timezone: from.timezone,
    passenger_seats: body.passenger_seats,
    seats_taken: 0,
    seats_left: body.passenger_seats,
    vehicle: body.vehicle ?? 'Own car',
    cost_per_person: body.cost_per_person ?? null,
    cost_shared: body.cost_shared,
    joining: body.joining,
    females_only: body.females_only,
    status: 'open',
    full: false,
    board_open: true,
    cohost_id: null,
    muted: false,
    can_request: false,
    travellers: [users.me],
    saved: false,
    is_host: true,
    is_traveller: false,
    my_request: null,
  };
}

/** Applies what the host changed this session: accepted people, Trip full, edits, delete. */
function withOverrides(trip: TripListItem): TripListItem[] {
  const o = overrides.get(trip.id);
  if (o?.deleted) return [];
  const extra = acceptedLive.get(trip.id) ?? [];
  const seatsLeft = trip.seats_left - extra.length;
  const merged: TripListItem = {
    ...trip,
    ...o?.edits,
    seats_taken: trip.seats_taken + extra.length,
    seats_left: seatsLeft,
    travellers: [...trip.travellers, ...extra],
    status: o?.full || seatsLeft <= 0 ? 'full' : trip.status,
  };
  if (o?.edits?.passenger_seats !== undefined) {
    merged.seats_left = o.edits.passenger_seats - merged.seats_taken;
    merged.status = o.full || merged.seats_left <= 0 ? 'full' : 'open';
  }
  return [merged];
}

export const mockTrips = (): TripListItem[] =>
  [
    ...initialTrips(),
    buildTrip(fullOwnTripSeed, tripSeeds.length),
    buildTrip(managedTripSeed, tripSeeds.length + 1),
    {
      ...buildTrip(completedTripSeed, tripSeeds.length + 2),
      status: 'completed' as const,
      can_request: false,
    },
  ]
    .map(({ traveller_ids, ...trip }) => ({
      ...trip,
      travellers: traveller_ids.map((id) => allUsers.find((u) => u.id === id)!),
      saved: saved.has(trip.id),
      is_host: trip.host.id === users.me.id,
    }))
    .concat(created.map((t) => ({ ...t, saved: saved.has(t.id) })))
    .flatMap(withOverrides)
    .sort((a, b) => a.departs_at.localeCompare(b.departs_at));

/** Minutes since local midnight in the trip's timezone (all mock trips are IST). */
export function startMinutes(iso: string): number {
  const ist = new Date(new Date(iso).getTime() + 330 * 60_000);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

/** Great-circle distance in km. */
function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Same order as the API: place id, then coordinates, then the name as text. */
function matchesEnd(place: Place, q: URLSearchParams, end: 'from' | 'to'): boolean {
  const near = q.get(`${end}_near`)?.split(',').map(Number);
  const centre =
    places.find((p) => p.id === q.get(`${end}_place_id`)) ??
    (near ? { lat: near[0]!, lng: near[1]! } : undefined);
  if (!centre) return has(place.name, q.get(end));
  return distanceKm(place, centre) <= Number(q.get(`${end}_radius_km`) ?? 5);
}

const has = (haystack: string, needle: string | null) =>
  !needle || haystack.toLowerCase().includes(needle.trim().toLowerCase());

/** Detail view of a mock trip for the signed-in user, with the viewer relationship flags. */
function detailOf(id: string): TripDetailView | undefined {
  const trip = mockTrips().find((t) => t.id === id);
  if (!trip) return undefined;
  const mine = sentStore().find(
    (r) => r.trip_id === id && (r.status === 'pending' || r.status === 'accepted'),
  );
  return {
    ...trip,
    cohost_id: overrides.get(id)?.cohostId ?? null,
    muted: overrides.get(id)?.muted ?? false,
    my_request: mine ? { id: mine.id, status: mine.status } : null,
    is_traveller:
      mine?.status === 'accepted' ||
      (!trip.is_host && trip.travellers.some((t) => t.id === users.me.id)),
  };
}

export const tripHandlers = [
  http.get('*/v1/trips/:id', ({ params }) => {
    const detail = detailOf(String(params.id));
    return detail
      ? HttpResponse.json(detail)
      : HttpResponse.json({ code: 'not_found', title: 'Trip not found' }, { status: 404 });
  }),
  http.post('*/v1/trips', async ({ request }) => {
    const body = (await request.json()) as Schemas['TripCreate'];
    const trip = tripFromBody(body);
    created.push(trip);
    return HttpResponse.json(trip, { status: 201 });
  }),
  http.post('*/v1/routes/preview', async ({ request }) => {
    const body = (await request.json()) as Schemas['RouteIn'];
    const extra = 10 * body.checkpoint_ids.length;
    const reply: Schemas['RouteOut'] = {
      drive_minutes: 45 + extra,
      ride_minutes: 60 + extra,
      distance_km: 32.4,
      polyline: 'mxgpBg~iaM~@DRjDiGXE~KlGr[',
    };
    return HttpResponse.json(reply);
  }),
  http.post('*/v1/trips/:id/start', ({ params }) => {
    const id = String(params.id);
    const current = overrides.get(id) ?? {};
    const started_at = new Date().toISOString();
    overrides.set(id, { ...current, edits: { ...current.edits, started_at } });
    return HttpResponse.json(detailOf(id));
  }),
  // GAP-05: host edits, including closing the trip with `full`.
  http.patch('*/v1/trips/:id', async ({ params, request }) => {
    const id = String(params.id);
    const trip = mockTrips().find((t) => t.id === id);
    if (!trip) {
      return HttpResponse.json({ code: 'not_found', title: 'Trip not found' }, { status: 404 });
    }
    const body = (await request.json()) as TripPatch;
    if (body.passenger_seats != null && body.passenger_seats < trip.seats_taken) {
      return HttpResponse.json(
        { code: 'seats_below_taken', title: 'Seats cannot be fewer than people going' },
        { status: 422 },
      );
    }
    const edits: Partial<TripListItem> = {};
    const from = places.find((p) => p.id === body.from_place_id);
    const to = places.find((p) => p.id === body.to_place_id);
    if (from) edits.from_place = from;
    if (to) edits.to_place = to;
    if (body.depart_date && body.window_start) {
      const [h, m] = body.window_start.split(':').map(Number) as [number, number];
      const [y, mo, d] = body.depart_date.split('-').map(Number) as [number, number, number];
      edits.departs_at = new Date(Date.UTC(y, mo - 1, d, h, m) - 330 * 60_000).toISOString();
    }
    if (body.checkpoint_ids) edits.checkpoints = byIds(body.checkpoint_ids);
    const minutes = body.window_minutes ?? trip.window_minutes;
    if (edits.departs_at || body.window_minutes) {
      const start = new Date(edits.departs_at ?? trip.departs_at).getTime();
      edits.window_minutes = minutes;
      edits.window_ends_at = new Date(start + minutes * 60_000).toISOString();
    }
    for (const key of ['passenger_seats', 'joining', 'females_only', 'cost_shared'] as const) {
      if (body[key] != null) Object.assign(edits, { [key]: body[key] });
    }
    const current = overrides.get(id) ?? {};
    overrides.set(id, {
      ...current,
      ...(body.full == null ? {} : { full: body.full }),
      edits: { ...current.edits, ...edits },
    });
    return HttpResponse.json(detailOf(id));
  }),
  // GAP-05: host deletes the trip.
  http.delete('*/v1/trips/:id', ({ params }) => {
    const id = String(params.id);
    if (!mockTrips().some((t) => t.id === id)) {
      return HttpResponse.json({ code: 'not_found', title: 'Trip not found' }, { status: 404 });
    }
    overrides.set(id, { ...overrides.get(id), deleted: true });
    return new HttpResponse(null, { status: 204 });
  }),
  // GAP-07: the host makes one traveller co-host, or removes them.
  http.put('*/v1/trips/:id/cohost', async ({ params, request }) => {
    const id = String(params.id);
    const { user_id } = (await request.json()) as { user_id: string };
    const trip = mockTrips().find((t) => t.id === id);
    if (!trip?.travellers.some((t) => t.id === user_id && t.id !== trip.host.id)) {
      return HttpResponse.json(
        { code: 'not_a_traveller', title: 'Not a traveller' },
        { status: 422 },
      );
    }
    overrides.set(id, { ...overrides.get(id), cohostId: user_id });
    return HttpResponse.json(detailOf(id));
  }),
  http.delete('*/v1/trips/:id/cohost', ({ params }) => {
    const id = String(params.id);
    overrides.set(id, { ...overrides.get(id), cohostId: null });
    return HttpResponse.json(detailOf(id));
  }),
  // GAP-09: mute and unmute one trip's notifications.
  http.put('*/v1/trips/:id/mute', ({ params }) => {
    const id = String(params.id);
    overrides.set(id, { ...overrides.get(id), muted: true });
    return new HttpResponse(null, { status: 204 });
  }),
  http.delete('*/v1/trips/:id/mute', ({ params }) => {
    const id = String(params.id);
    overrides.set(id, { ...overrides.get(id), muted: false });
    return new HttpResponse(null, { status: 204 });
  }),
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
    const kind = q.get('ride_type');
    const timeMin = q.get('time_min');
    const date = q.get('date');
    // Spec 7.3 filter rules: distance or substring on from/to, within an hour of the chosen time, AND.
    // Completed trips are left out of the list by default (GAP-04).
    const result = mockTrips().filter(
      (t) =>
        t.status !== 'completed' &&
        (kind === null || t.ride_type === kind) &&
        (date === null || localParts(t.departs_at, t.timezone).date === date) &&
        matchesEnd(t.from_place, q, 'from') &&
        matchesEnd(t.to_place, q, 'to') &&
        (timeMin === null || Math.abs(startMinutes(t.departs_at) - Number(timeMin)) <= 60),
    );
    return HttpResponse.json(result);
  }),
];
