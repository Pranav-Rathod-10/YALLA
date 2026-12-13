import type { Schemas } from '@yalla/api-client';

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-06-manage-trip-p1
 * One person on a trip as the host sees them in Manage.
 */
export type ManagedTraveller = {
  user: Schemas['UserSummary'];
  status: 'travelling' | 'dropped_out';
};

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-05-edit-and-delete-trip-p1
 * `PATCH /v1/trips/{id}` body. Every field is optional; `full` closes the trip to new requests.
 */
export type TripPatch = Partial<{
  full: boolean;
  title: string;
  pickup: string;
  passenger_seats: number;
  joining: Schemas['Joining'];
  females_only: boolean;
  cost_shared: boolean;
  departs_at: string;
  window_minutes: 15 | 30;
}>;
