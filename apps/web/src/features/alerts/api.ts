import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';

/** The signed-in user's alerts, newest first. */
export function useAlerts() {
  return useQuery({
    queryKey: queryKeys.alerts,
    queryFn: async () => unwrap(await api.GET('/v1/me/alerts', {})),
  });
}
