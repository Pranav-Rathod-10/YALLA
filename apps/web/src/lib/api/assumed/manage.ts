import type { Schemas } from '@yalla/api-client';

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-06-manage-trip-p1
 * One person on a trip as the host sees them in Manage.
 */
export type ManagedTraveller = {
  user: Schemas['UserSummary'];
  status: 'travelling' | 'dropped_out';
};
