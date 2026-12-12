import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';

import { toast } from '@/components/ui/Toaster';

import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import type { TripListItem } from '@/lib/api/assumed/trips';
import { queryKeys } from '@/lib/api/query-keys';

import { textFilter, type TripFilters } from './filters';

/** Trips matching the filters, soonest first. */
export function useTrips(filters: TripFilters) {
  return useQuery({
    queryKey: queryKeys.trips(filters),
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/trips', {
          params: {
            query: {
              from: textFilter(filters.from),
              to: textFilter(filters.to),
              time_min: filters.timeMin,
            },
          },
        }),
        // ASSUMED: list items also carry `travellers` (GAP-13).
      ) as TripListItem[],
  });
}

const tripsKey = ['trips'] as const;
const saveKey = ['trips', 'save'] as const;

/** Save or unsave a trip. The heart flips at once and rolls back if the call fails. */
export function useToggleSave() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: saveKey,
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      const params = { params: { path: { trip_id: id } } };
      const res = saved
        ? await api.PUT('/v1/trips/{trip_id}/save', params)
        : await api.DELETE('/v1/trips/{trip_id}/save', params);
      unwrap(res);
    },
    onMutate: async ({ id, saved }) => {
      await client.cancelQueries({ queryKey: tripsKey });
      const before = client.getQueriesData<TripListItem[]>({ queryKey: tripsKey });
      client.setQueriesData<TripListItem[]>({ queryKey: tripsKey }, (list) =>
        list?.map((t) => (t.id === id ? { ...t, saved } : t)),
      );
      return { before };
    },
    onError: (_err, _vars, ctx) => {
      ctx?.before.forEach(([key, data]) => client.setQueryData(key, data));
      toast('Could not update saved trips');
    },
    onSettled: () => {
      // A refetch while another save is still in flight could overwrite its optimistic state.
      if (client.isMutating({ mutationKey: saveKey }) <= 1) {
        return client.invalidateQueries({ queryKey: tripsKey });
      }
    },
  });
}
