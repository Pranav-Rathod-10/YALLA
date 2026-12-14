import type { Schemas, Trip, TripDetail } from '@yalla/api-client';

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-13-travellers-on-trip-list-items-p1
 * Trip cards show overlapping avatars of who is going, but list items only carry the host.
 */
export type TripListItem = Trip & {
  travellers: Schemas['UserSummary'][];
  /**
   * ASSUMED: docs/handoff/backend-gaps.md#gap-03-saved-trips-p1
   * `PUT/DELETE /trips/{id}/save` exist but nothing returns the saved state.
   */
  saved: boolean;
  /**
   * ASSUMED: docs/handoff/backend-gaps.md#gap-04-viewer-relationship-flags-p1
   * Whether the signed-in user is the host (cards show "You are hosting").
   */
  is_host: boolean;
};

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-04-viewer-relationship-flags-p1
 * Trip details has three views (visitor, accepted traveller, host), chosen from these flags.
 * `saved` is GAP-03.
 */
export type TripDetailView = TripDetail & {
  saved: boolean;
  is_host: boolean;
  is_traveller: boolean;
  /**
   * ASSUMED: docs/handoff/backend-gaps.md#gap-07-co-host-p2
   * The traveller the host made co-host, if any.
   */
  cohost_id?: string | null;
  /** The viewer's own request on this trip, if any. */
  my_request: { id: string; status: Schemas['RequestStatus'] } | null;
};

export type TripViewMode = 'host' | 'traveller' | 'visitor';

/** Which of the three views to show (spec 7.10). */
export function viewMode(trip: Pick<TripDetailView, 'is_host' | 'is_traveller'>): TripViewMode {
  if (trip.is_host) return 'host';
  if (trip.is_traveller) return 'traveller';
  return 'visitor';
}
