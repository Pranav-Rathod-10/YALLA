import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TripRequest } from '@yalla/api-client';

import type { ManagedTraveller, TripPatch } from '@/lib/api/assumed/manage';
import { assumedRequest } from '@/lib/api/assumed/http';
import { ApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';
import { toast } from '@/components/ui/Toaster';

/** Requests on one of your trips with the given status. ASSUMED endpoint (GAP-06). */
export function useTripRequests(
  tripId: string,
  status: 'pending' | 'accepted' | 'declined',
  enabled = true,
) {
  return useQuery({
    enabled,
    queryKey: queryKeys.tripRequests(tripId, status),
    queryFn: () =>
      assumedRequest<TripRequest[]>('GET', `/v1/trips/${tripId}/requests`, { query: { status } }),
  });
}

/** Travelling and dropped-out people on one of your trips. ASSUMED endpoint (GAP-06). */
export function useTripTravellers(tripId: string, enabled = true) {
  return useQuery({
    enabled,
    queryKey: queryKeys.tripTravellers(tripId),
    queryFn: () => assumedRequest<ManagedTraveller[]>('GET', `/v1/trips/${tripId}/travellers`),
  });
}

/** Edits a trip you host, e.g. flips Trip full. ASSUMED endpoint (GAP-05). */
export function useUpdateTrip(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: TripPatch) =>
      assumedRequest('PATCH', `/v1/trips/${tripId}`, { body: patch }),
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

/** Deletes a trip you host. ASSUMED endpoint (GAP-05). */
export function useDeleteTrip(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => assumedRequest('DELETE', `/v1/trips/${tripId}`),
    onError: () => toast('Could not delete the trip. Try again.'),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['trips'] });
      void client.invalidateQueries({ queryKey: ['requests'] });
    },
  });
}

/** Makes a traveller co-host (`userId`) or removes the co-host (`null`). ASSUMED (GAP-07). */
export function useSetCohost(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string | null) =>
      userId
        ? assumedRequest('PUT', `/v1/trips/${tripId}/cohost`, { body: { user_id: userId } })
        : assumedRequest('DELETE', `/v1/trips/${tripId}/cohost`),
    onError: () => toast('Could not change the co-host. Try again.'),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.trip(tripId) }),
  });
}
