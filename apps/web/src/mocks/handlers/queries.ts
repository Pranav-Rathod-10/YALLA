import { http, HttpResponse } from 'msw';

import { users } from '../data/users';
import { tripQueries } from '../state';
import { mockTrips } from './trips';

/** Queries (proposal 0003): the host sees all of them, anyone else only their own. */
export const queryHandlers = [
  http.get('*/v1/trips/:id/queries', ({ params }) => {
    const id = String(params.id);
    const isHost = mockTrips().find((t) => t.id === id)?.is_host;
    const all = tripQueries.get(id) ?? [];
    return HttpResponse.json(isHost ? all : all.filter((q) => q.asker.id === users.me.id));
  }),
  http.post('*/v1/trips/:id/queries', async ({ params, request }) => {
    const id = String(params.id);
    const { text } = (await request.json()) as { text: string };
    const all = tripQueries.get(id) ?? [];
    const query = {
      id: `query-${id}-${all.length + 1}`,
      trip_id: id,
      asker: users.me,
      text,
      reply: null,
      created_at: new Date().toISOString(),
      via_ai: false,
      reply_via_ai: false,
      replied_at: null,
    };
    tripQueries.set(id, [...all, query]);
    return HttpResponse.json(query, { status: 201 });
  }),
  http.post('*/v1/trips/:id/queries/:queryId/reply', async ({ params, request }) => {
    const id = String(params.id);
    const { text } = (await request.json()) as { text: string };
    const all = (tripQueries.get(id) ?? []).map((q) =>
      q.id === params.queryId ? { ...q, reply: text, replied_at: new Date().toISOString() } : q,
    );
    tripQueries.set(id, all);
    return HttpResponse.json(all.find((q) => q.id === params.queryId));
  }),
];
