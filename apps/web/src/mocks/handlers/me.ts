import { http, HttpResponse } from 'msw';

import { places } from '../data/places';
import { me } from '../data/users';
import { assistants, savedPlaces } from '../state';

const label = (value: unknown) => decodeURIComponent(String(value)).trim().toLowerCase();
const done = () => new HttpResponse(null, { status: 204 });

export const meHandlers = [
  http.get('*/v1/me', () => HttpResponse.json(me)),
  http.get('*/v1/me/places', () =>
    HttpResponse.json([...savedPlaces].map(([name, place]) => ({ label: name, place }))),
  ),
  http.put('*/v1/me/places/:label', async ({ params, request }) => {
    const { place_id } = (await request.json()) as { place_id: string };
    const place = places.find((p) => p.id === place_id)!;
    savedPlaces.set(label(params.label), place);
    return HttpResponse.json({ label: label(params.label), place });
  }),
  http.delete('*/v1/me/places/:label', ({ params }) => {
    savedPlaces.delete(label(params.label));
    return done();
  }),
  http.get('*/v1/me/agents', () => HttpResponse.json(assistants)),
  http.delete('*/v1/me/agents', () => {
    for (const a of assistants.agents) a.disconnected = true;
    return done();
  }),
  http.put('*/v1/me/agents', () => {
    for (const a of assistants.agents) a.disconnected = false;
    return done();
  }),
];
