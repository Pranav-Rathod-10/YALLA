import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toast } from '@/components/ui/Toaster';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import type { TripDetailView } from '@/lib/api/assumed/trips';
import { queryKeys } from '@/lib/api/query-keys';

/** Ask to join a trip, with an optional message. */
export function useSendRequest(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (message: string | null) =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/requests', {
          params: { path: { trip_id: tripId } },
          body: { message },
        }),
      ),
    onSuccess: (request) => {
      client.setQueryData<TripDetailView>(queryKeys.trip(tripId), (t) =>
        t ? { ...t, my_request: { id: request.id, status: request.status } } : t,
      );
      void client.invalidateQueries({ queryKey: queryKeys.trip(tripId) });
      void client.invalidateQueries({ queryKey: ['requests'] });
    },
    onError: () => toast('Could not send your request. Try again.'),
  });
}

/** Withdraw your own pending request. */
export function useCancelRequest(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (requestId: string) =>
      unwrap(
        await api.DELETE('/v1/requests/{request_id}', {
          params: { path: { request_id: requestId } },
        }),
      ),
    onSuccess: () => {
      client.setQueryData<TripDetailView>(queryKeys.trip(tripId), (t) =>
        t ? { ...t, my_request: null } : t,
      );
      void client.invalidateQueries({ queryKey: queryKeys.trip(tripId) });
      void client.invalidateQueries({ queryKey: ['requests'] });
    },
    onError: () => toast('Could not cancel your request. Try again.'),
  });
}

/** Requests you sent, or requests other people made on your trips, newest first. */
export function useRequests(direction: 'sent' | 'received') {
  return useQuery({
    queryKey: queryKeys.requests(direction),
    queryFn: async () =>
      unwrap(await api.GET('/v1/me/requests', { params: { query: { direction } } })),
  });
}
