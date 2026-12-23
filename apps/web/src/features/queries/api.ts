import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toast } from '@/components/ui/Toaster';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';

/** Queries on a trip: every one for the host and co-host, only your own otherwise. */
export function useTripQueries(tripId: string) {
  return useQuery({
    queryKey: queryKeys.tripQueries(tripId),
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/trips/{trip_id}/queries', { params: { path: { trip_id: tripId } } }),
      ),
  });
}

/** Ask the host something before requesting to join. */
export function useSendQuery(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (text: string) =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/queries', {
          params: { path: { trip_id: tripId } },
          body: { text },
        }),
      ),
    onSuccess: () => {
      toast('Query sent. You will get an alert when the host replies.');
      void client.invalidateQueries({ queryKey: queryKeys.tripQueries(tripId) });
    },
    onError: () => toast('Could not send your query. Try again.'),
  });
}

/** Host or co-host answers a query (one reply each, proposal 0003). */
export function useReplyToQuery(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ queryId, text }: { queryId: string; text: string }) =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/queries/{query_id}/reply', {
          params: { path: { trip_id: tripId, query_id: queryId } },
          body: { text },
        }),
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.tripQueries(tripId) }),
    onError: () => toast('Could not send your reply. Try again.'),
  });
}
