import type { Place, Schemas } from '@yalla/api-client';

/** Trip list item with viewer flags and up to four travellers (GAP-03, 04, 13). */
export type TripListItem = Schemas['TripOut'];
/** Trip details with the full traveller list. */
export type TripDetailView = Schemas['TripDetail'];
/** One line on a Trip Board (GAP-08). */
export type BoardMessage = Schemas['MessageOut'];
/** A rider's question with the host's reply (GAP-11). */
export type TripQuery = Schemas['QueryOut'];
/** One person on a trip as the host sees them in Manage (GAP-06). */
export type ManagedTraveller = Schemas['ManagedTraveller'];
/** `PATCH /v1/trips/{id}` body; `full` is the Trip full switch (GAP-05, 06). */
export type TripPatch = Schemas['TripUpdate'];
/** The signed-in user with home place and stats (GAP-02, 10). */
export type MeProfile = Schemas['Me'];

export type TripViewMode = 'host' | 'traveller' | 'visitor';

/** Which of the three views to show (spec 7.10). */
export function viewMode(trip: Pick<TripDetailView, 'is_host' | 'is_traveller'>): TripViewMode {
  if (trip.is_host) return 'host';
  if (trip.is_traveller) return 'traveller';
  return 'visitor';
}

/** "Panjim, Goa" from a place whose address is "Panjim, North Goa, Goa". */
export function cityLabel(place: Place | null | undefined): string | undefined {
  if (!place) return undefined;
  const region = place.address.split(',').at(-1)?.trim();
  return region && region !== place.city ? `${place.city}, ${region}` : place.city;
}
