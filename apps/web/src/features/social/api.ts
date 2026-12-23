import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';

/** Upcoming concerts, soonest first. */
export function useEvents() {
  return useQuery({
    queryKey: queryKeys.events,
    queryFn: async () =>
      unwrap(await api.GET('/v1/events', {})).sort((a, b) =>
        a.starts_at.localeCompare(b.starts_at),
      ),
  });
}
