import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import type { MeProfile } from '@/lib/api/types';
import { queryKeys } from '@/lib/api/query-keys';

/** The signed-in user's profile. */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => unwrap(await api.GET('/v1/me')) as MeProfile,
  });
}
