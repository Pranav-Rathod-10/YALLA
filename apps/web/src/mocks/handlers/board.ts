import { http, HttpResponse } from 'msw';

import type { BoardMessage } from '@/lib/api/types';

import { users } from '../data/users';
import { boards } from '../state';
import { mockTrips } from './trips';

/** Only the host and travellers may use a trip's board. */
function access(id: string) {
  const trip = mockTrips().find((t) => t.id === id);
  if (!trip) return { error: HttpResponse.json({ code: 'not_found' }, { status: 404 }) };
  const member = trip.travellers.some((t) => t.id === users.me.id) || trip.host.id === users.me.id;
  if (!member) {
    return {
      error: HttpResponse.json(
        { code: 'forbidden', title: 'Only people on the trip can open its board' },
        { status: 403 },
      ),
    };
  }
  return { trip };
}

export const boardHandlers = [
  // GAP-08: Trip Board messages, oldest first.
  http.get('*/v1/trips/:id/messages', ({ params }) => {
    const id = String(params.id);
    const { error } = access(id);
    return error ?? HttpResponse.json(boards.get(id) ?? []);
  }),
  http.post('*/v1/trips/:id/messages', async ({ params, request }) => {
    const id = String(params.id);
    const { trip, error } = access(id);
    if (error) return error;
    if (trip.status === 'completed') {
      return HttpResponse.json(
        { code: 'trip_completed', title: 'Chat is unavailable in this channel' },
        { status: 409 },
      );
    }
    const { text } = (await request.json()) as { text: string };
    const message: BoardMessage = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'message',
      sender: users.me,
      text,
      created_at: new Date().toISOString(),
      via_ai: false,
    };
    boards.set(id, [...(boards.get(id) ?? []), message]);
    return HttpResponse.json(message, { status: 201 });
  }),
];
