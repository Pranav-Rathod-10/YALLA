import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import type { MeProfile } from '@/lib/api/assumed/me';
import { queryKeys } from '@/lib/api/query-keys';

/** The signed-in user's profile. */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    // ASSUMED: the response also carries `home_place` (GAP-02) and profile stats (GAP-10).
    queryFn: async () => unwrap(await api.GET('/v1/me')) as MeProfile,
  });
}
