import type { Schemas } from '@yalla/api-client';

/**
 * ASSUMED: docs/handoff/backend-gaps.md#gap-08-trip-board-p1
 * One line on a Trip Board: a chat message or a system line such as "Dev R joined.".
 */
export type BoardMessage = {
  id: string;
  kind: 'message' | 'system';
  /** Null for system lines. */
  sender: Schemas['UserSummary'] | null;
  text: string;
  created_at: string;
};
