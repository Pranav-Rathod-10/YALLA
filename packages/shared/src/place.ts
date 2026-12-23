import type { Place } from '@yalla/api-client';

/** "Panjim, Goa" from a place whose address is "Panjim, North Goa, Goa". */
export function cityLabel(place: Place | null | undefined): string | undefined {
  if (!place) return undefined;
  const region = place.address.split(',').at(-1)?.trim();
  return region && region !== place.city ? `${place.city}, ${region}` : place.city;
}
