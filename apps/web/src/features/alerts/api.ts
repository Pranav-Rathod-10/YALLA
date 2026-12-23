import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { ensureOk, unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';

/** The signed-in user's alerts, newest first. */
export function useAlerts() {
  return useQuery({
    queryKey: queryKeys.alerts,
    queryFn: async () => unwrap(await api.GET('/v1/me/alerts', {})),
  });
}

/** Marks every alert read. Quiet on failure: the alerts simply stay unread until next time. */
export function useMarkAlertsRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => ensureOk(await api.POST('/v1/me/alerts/read', {})),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.alerts }),
  });
}
