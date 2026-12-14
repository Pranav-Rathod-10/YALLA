import { http, HttpResponse } from 'msw';
import type { TripRequest } from '@yalla/api-client';

import { MANAGED_TRIP_ID, managedTripSeed } from '../data/own-trips';
import { receivedRequests, sentRequests } from '../data/requests';
import { users } from '../data/users';
import { acceptedLive, droppedOut } from '../state';
import { mockTrips } from './trips';

/** Requests the signed-in mock user has sent. Reset between tests with `resetRequestState`. */
let sent: TripRequest[] = structuredClone(sentRequests);
/** Requests other people made on the signed-in user's trips. */
let received: TripRequest[] = ownReceived();
export const resetRequestState = () => {
  sent = structuredClone(sentRequests);
  received = ownReceived();
};
export const receivedStore = () => received;

/**
 * The spec sample's received requests sit on trips the mock user does not host. Point them at a
 * trip they do host so Manage has requests to show.
 */
function ownReceived(): TripRequest[] {
  return structuredClone(receivedRequests).map((r) => ({
    ...r,
    trip_id: MANAGED_TRIP_ID,
    trip_title: managedTripSeed.title,
    host: users.me,
  }));
}

const newestFirst = (a: TripRequest, b: TripRequest) => b.created_at.localeCompare(a.created_at);
export const sentStore = () => sent;

export const requestHandlers = [
  http.get('*/v1/me/requests', ({ request }) => {
    const direction = new URL(request.url).searchParams.get('direction') ?? 'sent';
    // Cancelled requests are withdrawn, so they do not show in the Sent list.
    const list = direction === 'received' ? received : sent.filter((r) => r.status !== 'cancelled');
    return HttpResponse.json([...list].sort(newestFirst));
  }),
  http.patch('*/v1/requests/:id', async ({ params, request }) => {
    const found = received.find((r) => r.id === params.id);
    if (!found) return HttpResponse.json({ code: 'not_found' }, { status: 404 });
    const { status } = (await request.json()) as { status: 'accepted' | 'declined' };
    if (status === 'accepted') {
      const trip = mockTrips().find((t) => t.id === found.trip_id);
      if (trip?.status === 'full') {
        return HttpResponse.json(
          { code: 'trip_full', title: 'Trip is full', status: 409, detail: 'This trip is full.' },
          { status: 409 },
        );
      }
      const already = trip?.travellers.some((t) => t.id === found.requester.id);
      if (!already) {
        acceptedLive.set(found.trip_id, [
          ...(acceptedLive.get(found.trip_id) ?? []),
          found.requester,
        ]);
      }
    }
    found.status = status;
    found.decided_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),
  // ASSUMED (GAP-06): Manage lists for one trip.
  http.get('*/v1/trips/:id/requests', ({ params, request }) => {
    const status = new URL(request.url).searchParams.get('status');
    const list = received
      .filter((r) => r.trip_id === params.id && (!status || r.status === status))
      .sort(newestFirst);
    return HttpResponse.json(list);
  }),
  http.get('*/v1/trips/:id/travellers', ({ params }) => {
    const id = String(params.id);
    const trip = mockTrips().find((t) => t.id === id);
    const travelling = (trip?.travellers ?? []).filter((t) => t.id !== trip?.host.id);
    return HttpResponse.json([
      ...travelling.map((user) => ({ user, status: 'travelling' })),
      ...(droppedOut.get(id) ?? []).map((user) => ({ user, status: 'dropped_out' })),
    ]);
  }),
  http.post('*/v1/trips/:id/requests', async ({ params, request }) => {
    const trip = mockTrips().find((t) => t.id === params.id);
    if (!trip) return HttpResponse.json({ code: 'not_found' }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as { message?: string | null };
    const created: TripRequest = {
      id: `request-new-${sent.length + 1}`,
      trip_id: trip.id,
      trip_title: trip.title,
      host: trip.host,
      requester: users.me,
      message: body.message ?? null,
      status: 'pending',
      created_at: new Date().toISOString(),
      decided_at: null,
    };
    sent = [created, ...sent];
    return HttpResponse.json(created, { status: 201 });
  }),
  http.delete('*/v1/requests/:id', ({ params }) => {
    const found = sent.find((r) => r.id === params.id);
    if (!found) return HttpResponse.json({ code: 'not_found' }, { status: 404 });
    found.status = 'cancelled';
    found.decided_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),
];
