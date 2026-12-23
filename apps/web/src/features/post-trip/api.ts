import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Schemas } from '@yalla/api-client';

import { toast } from '@/components/ui/Toaster';
import { api } from '@/lib/api/client';
import { reasonOr, unwrap } from '@/lib/api/errors';

/** Creates a trip. On success the Trips list is refetched so the new trip shows up. */
export function useCreateTrip() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: Schemas['TripCreate']) =>
      unwrap(await api.POST('/v1/trips', { body })),
    onSuccess: () => client.invalidateQueries({ queryKey: ['trips'] }),
    onError: (err) => toast(reasonOr(err, 'Could not post your trip. Try again.')),
  });
}
