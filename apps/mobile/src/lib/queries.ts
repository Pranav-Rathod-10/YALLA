import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Schemas } from '@yalla/api-client';

import { api, ensureOk, unwrap } from './api';
import { showError } from './toast';

/** The signed-in user. */
export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: async () => unwrap(await api.GET('/v1/me')) });

export const useAlerts = () =>
  useQuery({
    queryKey: ['alerts'],
    queryFn: async () => unwrap(await api.GET('/v1/me/alerts')),
    refetchInterval: 60_000,
  });

export const useTrip = (id: string) =>
  useQuery({
    queryKey: ['trip', id],
    queryFn: async () =>
      unwrap(await api.GET('/v1/trips/{trip_id}', { params: { path: { trip_id: id } } })),
  });

/** Everything that shows trips or requests is out of date after one of them changed. */
function useRefreshTrips() {
  const client = useQueryClient();
  return () => {
    for (const key of ['trip', 'trips', 'requests', 'manage']) {
      void client.invalidateQueries({ queryKey: [key] });
    }
  };
}

/** Runs `call`, then refreshes trips and requests; shows the reason when it fails. */
export function useTripAction<T, R>(call: (input: T) => Promise<R>, onSuccess?: (r: R) => void) {
  const refresh = useRefreshTrips();
  return useMutation({
    mutationFn: call,
    onSuccess: (result) => {
      onSuccess?.(result);
      refresh();
    },
    onError: showError,
  });
}

export const useDecide = () =>
  useTripAction(async (v: { id: string; status: 'accepted' | 'declined' }) =>
    unwrap(
      await api.PATCH('/v1/requests/{request_id}', {
        params: { path: { request_id: v.id } },
        body: { status: v.status },
      }),
    ),
  );

export const useSaveTrip = () =>
  useTripAction(async (v: { id: string; saved: boolean }) => {
    const params = { path: { trip_id: v.id } };
    ensureOk(
      v.saved
        ? await api.PUT('/v1/trips/{trip_id}/save', { params })
        : await api.DELETE('/v1/trips/{trip_id}/save', { params }),
    );
  });

export const useUpdateTrip = (id: string, onSuccess?: () => void) =>
  useTripAction(
    async (body: Schemas['TripUpdate']) =>
      unwrap(await api.PATCH('/v1/trips/{trip_id}', { params: { path: { trip_id: id } }, body })),
    onSuccess,
  );
