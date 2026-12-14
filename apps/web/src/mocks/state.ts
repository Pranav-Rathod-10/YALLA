import type { Schemas } from '@yalla/api-client';

import type { TripListItem } from '@/lib/api/assumed/trips';

import { MANAGED_TRIP_ID } from './data/own-trips';
import { users } from './data/users';

type UserSummary = Schemas['UserSummary'];

/** Changes a host made to a trip during the session (Trip full, edits, delete, co-host). */
export type TripOverride = {
  full?: boolean;
  deleted?: boolean;
  cohostId?: string | null;
  edits?: Partial<TripListItem>;
};

export const overrides = new Map<string, TripOverride>();
/** People accepted during the session, beyond the sample travellers. */
export const acceptedLive = new Map<string, UserSummary[]>();
/** Travellers who left a trip. */
export const droppedOut = new Map<string, UserSummary[]>();

export function resetMockState() {
  overrides.clear();
  acceptedLive.clear();
  droppedOut.clear();
  droppedOut.set(MANAGED_TRIP_ID, [users.sana]);
}
resetMockState();
