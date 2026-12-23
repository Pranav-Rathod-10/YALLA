import type { Schemas } from '@yalla/api-client';

import type { TripListItem } from '@/lib/api/types';

import type { BoardMessage, TripQuery } from '@/lib/api/types';

import { COMPLETED_TRIP_ID, MANAGED_TRIP_ID } from './data/own-trips';
import { users } from './data/users';

type UserSummary = Schemas['UserSummary'];

/** Changes a host made to a trip during the session (Trip full, edits, delete, co-host). */
export type TripOverride = {
  full?: boolean;
  deleted?: boolean;
  cohostId?: string | null;
  muted?: boolean;
  edits?: Partial<TripListItem>;
};

export const overrides = new Map<string, TripOverride>();
/** People accepted during the session, beyond the sample travellers. */
export const acceptedLive = new Map<string, UserSummary[]>();
/** Travellers who left a trip. */
export const droppedOut = new Map<string, UserSummary[]>();

/** Trip Board messages per trip, oldest first. */
export const boards = new Map<string, BoardMessage[]>();

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

function seedBoards() {
  boards.set(MANAGED_TRIP_ID, [
    {
      id: 'm1',
      kind: 'system',
      sender: null,
      text: 'Dev R joined.',
      created_at: ago(2 * 1440),
      via_ai: false,
    },
    {
      id: 'm2',
      kind: 'message',
      sender: users.dev,
      text: 'Hi! Where exactly should we meet?',
      created_at: ago(2 * 1440 - 5),
      via_ai: false,
    },
    {
      id: 'm3',
      kind: 'message',
      sender: users.me,
      text: 'Panjim bus stand, gate 2. Cab leaves at 10.',
      created_at: ago(2 * 1440 - 9),
      via_ai: false,
    },
    {
      id: 'm4',
      kind: 'message',
      sender: users.dev,
      text: 'Perfect, see you there.',
      created_at: ago(1440),
      via_ai: false,
    },
  ]);
  boards.set(COMPLETED_TRIP_ID, [
    {
      id: 'c1',
      kind: 'system',
      sender: null,
      text: 'Rohan S joined.',
      created_at: ago(5 * 1440),
      via_ai: false,
    },
    {
      id: 'c2',
      kind: 'message',
      sender: users.aditi,
      text: 'Thanks everyone, that was fun!',
      created_at: ago(3 * 1440 - 120),
      via_ai: false,
    },
  ]);
}

/** Queries per trip, oldest first. */
export const tripQueries = new Map<string, TripQuery[]>();

/** When each alert was marked read by `POST /v1/me/alerts/read`. */
export const readAlerts = new Map<string, string>();

export function resetMockState() {
  readAlerts.clear();
  boards.clear();
  seedBoards();
  tripQueries.clear();
  tripQueries.set(MANAGED_TRIP_ID, [
    {
      id: 'q1',
      trip_id: MANAGED_TRIP_ID,
      asker: users.aditi,
      text: 'Is there space for a big suitcase?',
      reply: null,
      created_at: ago(180),
      via_ai: false,
      reply_via_ai: false,
      replied_at: null,
    },
  ]);
  overrides.clear();
  acceptedLive.clear();
  droppedOut.clear();
  droppedOut.set(MANAGED_TRIP_ID, [users.sana]);
}
resetMockState();
