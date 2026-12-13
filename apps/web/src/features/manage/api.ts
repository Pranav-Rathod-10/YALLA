import { useQuery } from '@tanstack/react-query';
import type { TripRequest } from '@yalla/api-client';

import type { ManagedTraveller } from '@/lib/api/assumed/manage';
import { assumedRequest } from '@/lib/api/assumed/http';
import { queryKeys } from '@/lib/api/query-keys';

/** Requests on one of your trips with the given status. ASSUMED endpoint (GAP-06). */
export function useTripRequests(tripId: string, status: 'pending' | 'accepted' | 'declined') {
  return useQuery({
    queryKey: queryKeys.tripRequests(tripId, status),
    queryFn: () =>
      assumedRequest<TripRequest[]>('GET', `/v1/trips/${tripId}/requests`, { query: { status } }),
  });
}

/** Travelling and dropped-out people on one of your trips. ASSUMED endpoint (GAP-06). */
export function useTripTravellers(tripId: string) {
  return useQuery({
    queryKey: queryKeys.tripTravellers(tripId),
    queryFn: () => assumedRequest<ManagedTraveller[]>('GET', `/v1/trips/${tripId}/travellers`),
  });
}
