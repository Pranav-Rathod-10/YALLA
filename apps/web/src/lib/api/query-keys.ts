import type { TripsQuery } from '@/features/trips/filters';

/** Central query keys so invalidation never relies on string typos. */
export const queryKeys = {
  me: ['me'] as const,
  savedPlaces: ['me', 'places'] as const,
  assistants: ['me', 'agents'] as const,
  /** Place ids in driving order. */
  route: (ids: string[], seats: number) => ['route', seats, ...ids] as const,
  events: ['events'] as const,
  alerts: ['alerts'] as const,
  /** The browser's GPS position, kept in memory only. */
  position: ['position'] as const,
  placeSearch: (q: string) => ['places', 'search', q] as const,
  requests: (direction: 'sent' | 'received') => ['requests', direction] as const,
  trips: (query: TripsQuery) => ['trips', query] as const,
  /** Not under `['trips']`, so list updates never touch a single trip's shape. */
  trip: (id: string) => ['trip', id] as const,
  /** Pending, accepted or declined requests on one of your trips (Manage). */
  tripRequests: (id: string, status: string) => ['requests', 'trip', id, status] as const,
  tripBoard: (id: string) => ['trip', id, 'board'] as const,
  tripQueries: (id: string) => ['trip', id, 'queries'] as const,
  tripTravellers: (id: string) => ['trip', id, 'travellers'] as const,
};
