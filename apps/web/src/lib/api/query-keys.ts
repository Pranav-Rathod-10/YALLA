import type { TripFilters } from '@/features/trips/filters';

/** Central query keys so invalidation never relies on string typos. */
export const queryKeys = {
  me: ['me'] as const,
  placeSearch: (q: string) => ['places', 'search', q] as const,
  requests: (direction: 'sent' | 'received') => ['requests', direction] as const,
  trips: (filters: TripFilters) => ['trips', filters] as const,
  /** Not under `['trips']`, so list updates never touch a single trip's shape. */
  trip: (id: string) => ['trip', id] as const,
};
