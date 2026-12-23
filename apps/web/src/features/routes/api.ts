import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toast } from '@/components/ui/Toaster';
import { api } from '@/lib/api/client';
import { toApiError, unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';

/** Driving time and line for the places picked so far, while posting or editing a trip. */
export function useRoutePreview(from?: string, to?: string, checkpoints: string[] = [], seats = 2) {
  return useQuery({
    queryKey: queryKeys.route([from ?? '', ...checkpoints, to ?? ''], seats),
    enabled: Boolean(from && to && from !== to),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    retry: false,
    queryFn: async () =>
      unwrap(
        await api.POST('/v1/routes/preview', {
          body: { from_place_id: from!, to_place_id: to!, checkpoint_ids: checkpoints, seats },
        }),
      ),
  });
}

/** Host or co-host: the cab is moving, so the arrival time stops shifting. */
export function useStartRide(tripId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/start', { params: { path: { trip_id: tripId } } }),
      ),
    onSuccess: (trip) => {
      client.setQueryData(queryKeys.trip(tripId), trip);
      void client.invalidateQueries({ queryKey: ['trips'] });
      toast('Ride started');
    },
    onError: (err) => toast(toApiError(err).message),
  });
}
