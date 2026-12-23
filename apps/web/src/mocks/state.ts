import type { Place, Schemas } from '@yalla/api-client';

import type { TripListItem } from '@/lib/api/types';

import type { BoardMessage, TripQuery } from '@/lib/api/types';

import { COMPLETED_TRIP_ID, MANAGED_TRIP_ID } from './data/own-trips';
import { placeByName } from './data/places';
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
      text: 'Daniel R joined.',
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
      text: 'Jake S joined.',
      created_at: ago(5 * 1440),
      via_ai: false,
    },
    {
      id: 'c2',
      kind: 'message',
      sender: users.anna,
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

/** Places the person named, by label. */
export const savedPlaces = new Map<string, Place>();
/** AI assistants connected to the account and what they did. */
export const assistants: Schemas['AgentsOut'] = { agents: [], actions: [] };

export function resetMockState() {
  savedPlaces.clear();
  savedPlaces.set('home', placeByName('Panjim'));
  assistants.agents = [
    {
      client_id: 'https://claude.ai/oauth/client',
      name: 'claude.ai',
      scopes: ['yalla:read', 'yalla:book'],
      connected_at: ago(600),
      last_used_at: ago(5),
      disconnected: false,
    },
  ];
  assistants.actions = [
    {
      id: 'action-1',
      client_id: 'https://claude.ai/oauth/client',
      tool: 'book_ride',
      trip_id: MANAGED_TRIP_ID,
      created_at: ago(5),
    },
  ];
  readAlerts.clear();
  boards.clear();
  seedBoards();
  tripQueries.clear();
  tripQueries.set(MANAGED_TRIP_ID, [
    {
      id: 'q1',
      trip_id: MANAGED_TRIP_ID,
      asker: users.anna,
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
  droppedOut.set(MANAGED_TRIP_ID, [users.sarah]);
}
resetMockState();
