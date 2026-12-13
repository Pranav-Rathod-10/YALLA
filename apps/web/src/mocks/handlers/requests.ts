import { http, HttpResponse } from 'msw';
import type { TripRequest } from '@yalla/api-client';

import { sentRequests } from '../data/requests';
import { users } from '../data/users';
import { mockTrips } from './trips';

/** Requests the signed-in mock user has sent. Reset between tests with `resetRequestState`. */
let sent: TripRequest[] = structuredClone(sentRequests);
export const resetRequestState = () => {
  sent = structuredClone(sentRequests);
};
export const sentStore = () => sent;

export const requestHandlers = [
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
    return new HttpResponse(null, { status: 204 });
  }),
];
