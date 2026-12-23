import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TripRequest } from '@yalla/api-client';

import type { ManagedTraveller, TripPatch } from '@/lib/api/types';
import { api } from '@/lib/api/client';
import { ApiError, ensureOk, unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';
import { toast } from '@/components/ui/Toaster';

/** Requests on one of your trips with the given status. (GAP-06). */
export function useTripRequests(
  tripId: string,
  status: 'pending' | 'accepted' | 'declined',
  enabled = true,
) {
  return useQuery({
    enabled,
    queryKey: queryKeys.tripRequests(tripId, status),
    queryFn: async (): Promise<TripRequest[]> =>
      unwrap(
        await api.GET('/v1/trips/{trip_id}/requests', {
          params: { path: { trip_id: tripId }, query: { status } },
        }),
      ),
  });
}

/** Travelling and dropped-out people on one of your trips. (GAP-06). */
export function useTripTravellers(tripId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: queryKeys.tripTravellers(tripId),
    queryFn: async (): Promise<ManagedTraveller[]> =>
      unwrap(
        await api.GET('/v1/trips/{trip_id}/travellers', { params: { path: { trip_id: tripId } } }),
      ),
  });
}

/** Edits a trip you host, e.g. flips Trip full. (GAP-05). */
export function useUpdateTrip(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (patch: TripPatch) =>
      unwrap(
        await api.PATCH('/v1/trips/{trip_id}', {
          params: { path: { trip_id: tripId } },
          body: patch,
        }),
      ),
    // A 422 carries the server's reason (e.g. date in the past, fewer seats than people going).
    onError: (err) =>
      toast(
        err instanceof ApiError && err.status === 422
          ? err.message
          : 'Could not update the trip. Try again.',
      ),
    onSettled: () => {
      void client.invalidateQueries({ queryKey: queryKeys.trip(tripId) });
      void client.invalidateQueries({ queryKey: ['trips'] });
    },
  });
}

/** Deletes a trip you host. (GAP-05). */
export function useDeleteTrip(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      ensureOk(await api.DELETE('/v1/trips/{trip_id}', { params: { path: { trip_id: tripId } } })),
    onError: () => toast('Could not delete the trip. Try again.'),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['trips'] });
      void client.invalidateQueries({ queryKey: ['requests'] });
    },
  });
}

/** Makes a traveller co-host (`userId`) or removes the co-host (`null`). (GAP-07). */
export function useSetCohost(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string | null) =>
      unwrap(
        userId
          ? await api.PUT('/v1/trips/{trip_id}/cohost', {
              params: { path: { trip_id: tripId } },
              body: { user_id: userId },
            })
          : await api.DELETE('/v1/trips/{trip_id}/cohost', {
              params: { path: { trip_id: tripId } },
            }),
      ),
    onError: () => toast('Could not change the co-host. Try again.'),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.trip(tripId) }),
  });
}
