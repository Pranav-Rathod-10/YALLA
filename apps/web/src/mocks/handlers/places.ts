import { http, HttpResponse } from 'msw';

import { places } from '../data/places';

/** Spec 8.1: prefix matches rank first, then other substring matches. */
export function searchPlaces(q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const starts = places.filter((p) => p.name.toLowerCase().startsWith(needle));
  const contains = places.filter(
    (p) =>
      !starts.includes(p) &&
      (p.name.toLowerCase().includes(needle) || p.address.toLowerCase().includes(needle)),
  );
  return [...starts, ...contains];
}

export const placeHandlers = [
  http.get('*/v1/places/search', ({ request }) => {
    const q = new URL(request.url).searchParams.get('q') ?? '';
    return HttpResponse.json(searchPlaces(q));
  }),
];
