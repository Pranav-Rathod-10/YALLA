import { useQuery } from '@tanstack/react-query';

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
