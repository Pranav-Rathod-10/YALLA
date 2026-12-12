import type { Trip, Schemas } from '@yalla/api-client';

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
  saved: boolean /**
   * ASSUMED: docs/handoff/backend-gaps.md#gap-04-viewer-relationship-flags-p1
   * Whether the signed-in user is the host (cards show "You are hosting").
   */;
  is_host: boolean;
};
