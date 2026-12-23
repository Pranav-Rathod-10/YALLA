import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { toast } from '@/components/ui/Toaster';
import { ensureOk, reasonOr, unwrap } from '@/lib/api/errors';
import type { MeProfile } from '@/lib/api/types';
import { queryKeys } from '@/lib/api/query-keys';

/** The signed-in user's profile. */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => unwrap(await api.GET('/v1/me')) as MeProfile,
  });
}

/** Home, work and other places the person named. */
export function useSavedPlaces() {
  return useQuery({
    queryKey: queryKeys.savedPlaces,
    queryFn: async () => unwrap(await api.GET('/v1/me/places')),
  });
}

/** Changes one saved place: a place id saves or replaces it, null removes it. */
export function useChangeSavedPlace() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ label, placeId }: { label: string; placeId: string | null }) => {
      const params = { path: { label } };
      ensureOk(
        placeId === null
          ? await api.DELETE('/v1/me/places/{label}', { params })
          : await api.PUT('/v1/me/places/{label}', { params, body: { place_id: placeId } }),
      );
    },
    // Home is also on the profile, so everything under `me` is refreshed.
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.me }),
    onError: (err) => toast(reasonOr(err, 'Could not save that. Try again.')),
  });
}

/** AI assistants that act for the person, and what they changed lately. */
export function useAssistants() {
  return useQuery({
    queryKey: queryKeys.assistants,
    queryFn: async () => unwrap(await api.GET('/v1/me/agents')),
  });
}

export function useBlockAssistant() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ clientId, blocked }: { clientId: string; blocked: boolean }) => {
      const params = { query: { client_id: clientId } };
      ensureOk(
        blocked
          ? await api.DELETE('/v1/me/agents', { params })
          : await api.PUT('/v1/me/agents', { params }),
      );
    },
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.assistants }),
    onError: (err) => toast(reasonOr(err, 'Could not change that. Try again.')),
  });
}
