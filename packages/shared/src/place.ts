import type { Place } from '@yalla/api-client';

/** "Panjim, Goa": the city, or the place itself when its city is only the state, then the state. */
export function cityLabel(place: Place | null | undefined): string | undefined {
  if (!place) return undefined;
  const region = place.address.split(',').at(-1)?.trim();
  if (!region) return place.city;
  const near = place.city === region ? place.name : place.city;
  return near === region ? region : `${near}, ${region}`;
}
