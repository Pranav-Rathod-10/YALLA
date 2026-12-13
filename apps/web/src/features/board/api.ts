import { useQuery } from '@tanstack/react-query';

import type { BoardMessage } from '@/lib/api/assumed/board';
import { assumedRequest } from '@/lib/api/assumed/http';
import { queryKeys } from '@/lib/api/query-keys';

/** How often an open board checks for new messages. Real time is optional for v1 (GAP-08). */
export const BOARD_POLL_MS = 5000;

/** Messages of a trip's board, oldest first. ASSUMED endpoint (GAP-08). */
export function useBoardMessages(tripId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: queryKeys.tripBoard(tripId),
    queryFn: () => assumedRequest<BoardMessage[]>('GET', `/v1/trips/${tripId}/messages`),
    refetchInterval: BOARD_POLL_MS,
  });
}
