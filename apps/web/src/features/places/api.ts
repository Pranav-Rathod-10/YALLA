import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';
import { queryKeys } from '@/lib/api/query-keys';

/** The location sheet shows at most five suggestions (spec 8.1). */
export const MAX_SUGGESTIONS = 5;

/** Place suggestions for the text typed so far. Idle until there is text. */
export function usePlaceSearch(text: string) {
  const q = text.trim();
  return useQuery({
    queryKey: queryKeys.placeSearch(q),
    enabled: q.length > 0,
    // Keep the old list on screen while the next keystroke loads, so it does not flicker.
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrap(await api.GET('/v1/places/search', { params: { query: { q } } })).slice(
        0,
        MAX_SUGGESTIONS,
      ),
  });
}
