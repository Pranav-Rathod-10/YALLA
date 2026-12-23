import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';

import { toast } from '@/components/ui/Toaster';

import { api } from '@/lib/api/client';
import { ensureOk, unwrap } from '@/lib/api/errors';
import type { TripDetailView, TripListItem } from '@/lib/api/types';
import { queryKeys } from '@/lib/api/query-keys';
import { useCurrentPosition } from '@/features/places/useCurrentPosition';

import { toTripsQuery, usesCurrentLocation, type TripFilters } from './filters';

/**
 * Trips matching the filters, soonest first. With "Current location" it first asks the browser
 * where the user is; `locationFailed` means it could not find out, so nothing was searched.
 */
export function useTrips(filters: TripFilters) {
  const needsPosition = usesCurrentLocation(filters);
  const position = useCurrentPosition(needsPosition);
  const query = toTripsQuery(filters, needsPosition ? position.data : undefined);
  const trips = useQuery({
    queryKey: queryKeys.trips(query),
    enabled: !needsPosition || position.data !== undefined,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/trips', {
          params: { query },
        }),
      ) as TripListItem[],
  });
  return {
    ...trips,
    locationFailed: needsPosition && position.isError,
    retryLocation: position.refetch,
  };
}

/** One trip with the viewer's relationship to it. */
export function useTrip(id: string) {
  return useQuery({
    queryKey: queryKeys.trip(id),
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/trips/{trip_id}', { params: { path: { trip_id: id } } }),
      ) as TripDetailView,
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
      ensureOk(res);
    },
    onMutate: async ({ id, saved }) => {
      await client.cancelQueries({ queryKey: tripsKey });
      const before = client.getQueriesData<TripListItem[]>({ queryKey: tripsKey });
      client.setQueriesData<TripListItem[]>({ queryKey: tripsKey }, (list) =>
        list?.map((t) => (t.id === id ? { ...t, saved } : t)),
      );
      const detailKey = queryKeys.trip(id);
      const detailBefore = client.getQueryData<TripDetailView>(detailKey);
      client.setQueryData<TripDetailView>(detailKey, (t) => (t ? { ...t, saved } : t));
      return { before, detailBefore, id };
    },
    onError: (_err, _vars, ctx) => {
      ctx?.before.forEach(([key, data]) => client.setQueryData(key, data));
      if (ctx) client.setQueryData(queryKeys.trip(ctx.id), ctx.detailBefore);
      toast('Could not update saved trips');
    },
    onSettled: () => {
      // A refetch while another save is still in flight could overwrite its optimistic state.
      if (client.isMutating({ mutationKey: saveKey }) <= 1) {
        return Promise.all([
          client.invalidateQueries({ queryKey: tripsKey }),
          client.invalidateQueries({ queryKey: ['trip'] }),
        ]);
      }
    },
  });
}

/** Mute or unmute one trip's notifications. The menu flips at once and rolls back on failure. */
export function useToggleMute(tripId: string) {
  const client = useQueryClient();
  const key = queryKeys.trip(tripId);
  const setMuted = (muted: boolean) =>
    client.setQueryData<TripDetailView>(key, (t) => (t ? { ...t, muted } : t));
  return useMutation({
    mutationFn: async (muted: boolean) => {
      const params = { params: { path: { trip_id: tripId } } };
      ensureOk(
        muted
          ? await api.PUT('/v1/trips/{trip_id}/mute', params)
          : await api.DELETE('/v1/trips/{trip_id}/mute', params),
      );
    },
    onMutate: async (muted) => {
      await client.cancelQueries({ queryKey: key, exact: true });
      setMuted(muted);
    },
    onSuccess: (_data, muted) => toast(muted ? 'Notifications muted' : 'Notifications unmuted'),
    onError: (_err, muted) => {
      setMuted(!muted);
      toast('Could not change notifications. Try again.');
    },
  });
}
