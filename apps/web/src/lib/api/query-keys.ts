/** Central query keys so invalidation never relies on string typos. */
export const queryKeys = {
  me: ['me'] as const,
  placeSearch: (q: string) => ['places', 'search', q] as const,
};
