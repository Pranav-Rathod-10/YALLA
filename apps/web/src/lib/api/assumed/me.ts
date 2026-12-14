import type { Me, Place } from '@yalla/api-client';

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-02-profile-ownership-p0
 * The API's `Me` has only `home_place_id`; the header needs the place itself.
 */
export type MeWithHome = Me & { home_place: Place | null };

/** "Panjim, Goa" from a place whose address is "Panjim, North Goa, Goa". */
export function cityLabel(place: Place | null | undefined): string | undefined {
  if (!place) return undefined;
  const region = place.address.split(',').at(-1)?.trim();
  return region && region !== place.city ? `${place.city}, ${region}` : place.city;
}
