import { http, HttpResponse } from 'msw';
import type { TripRequest } from '@yalla/api-client';

import { receivedRequests, sentRequests } from '../data/requests';
import { users } from '../data/users';
import { mockTrips } from './trips';

/** Requests the signed-in mock user has sent. Reset between tests with `resetRequestState`. */
let sent: TripRequest[] = structuredClone(sentRequests);
/** Requests other people made on the signed-in user's trips. */
let received: TripRequest[] = structuredClone(receivedRequests);
export const resetRequestState = () => {
  sent = structuredClone(sentRequests);
  received = structuredClone(receivedRequests);
};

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
    found.status = status;
    found.decided_at = new Date().toISOString();
    return HttpResponse.json(found);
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
