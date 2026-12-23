import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Schemas } from '@yalla/api-client';

import { toast } from '@/components/ui/Toaster';

import type { BoardMessage } from '@/lib/api/types';
import { api } from '@/lib/api/client';
import { ApiError, unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';

/** How often an open board checks for new messages. Real time is optional for v1 (GAP-08). */
export const BOARD_POLL_MS = 5000;

/** Messages of a trip's board, oldest first (GAP-08). */
export function useBoardMessages(tripId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: queryKeys.tripBoard(tripId),
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/trips/{trip_id}/messages', { params: { path: { trip_id: tripId } } }),
      ),
    refetchInterval: BOARD_POLL_MS,
  });
}

/**
 * Posts a message. It shows up at once (as `sender`) and is removed again if sending fails,
 * so the text is never silently lost: `onError` hands it back to the caller.
 */
export function useSendMessage(tripId: string, sender: Schemas['UserSummary'] | undefined) {
  const client = useQueryClient();
  const key = queryKeys.tripBoard(tripId);
  const mutationKey = ['board-send', tripId];
  return useMutation({
    mutationKey,
    mutationFn: async (text: string) =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/messages', {
          params: { path: { trip_id: tripId } },
          body: { text },
        }),
      ),
    onMutate: async (text) => {
      await client.cancelQueries({ queryKey: key });
      const temp: BoardMessage = {
        id: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'message',
        sender: sender ?? null,
        text,
        created_at: new Date().toISOString(),
        via_ai: false,
      };
      client.setQueryData<BoardMessage[]>(key, (list) => [...(list ?? []), temp]);
      return { tempId: temp.id };
    },
    onError: (err, _text, ctx) => {
      client.setQueryData<BoardMessage[]>(key, (list) => list?.filter((m) => m.id !== ctx?.tempId));
      toast(
        err instanceof ApiError && err.code === 'trip_completed'
          ? 'This trip is over, so the chat is closed.'
          : 'Could not send your message. Try again.',
      );
    },
    onSettled: () => {
      if (client.isMutating({ mutationKey }) > 1) return;
      void client.invalidateQueries({ queryKey: key });
    },
  });
}
