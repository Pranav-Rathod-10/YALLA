import type { Trip, Schemas } from '@yalla/api-client';

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-13-travellers-on-trip-list-items-p1
 * Trip cards show overlapping avatars of who is going, but list items only carry the host.
 */
export type TripListItem = Trip & { travellers: Schemas['UserSummary'][] };
