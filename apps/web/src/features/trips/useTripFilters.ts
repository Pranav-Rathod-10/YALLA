import { useSearchParams } from 'react-router';

import { filtersFromParams, withFilter, type TripFilters } from './filters';

/** Trips filters stored in the URL query string. */
export function useTripFilters() {
  const [params, setParams] = useSearchParams();
  const filters = filtersFromParams(params);
  const setFilter = (key: keyof TripFilters, value: string | number | undefined) =>
    setParams((prev) => withFilter(prev, key, value), { replace: true });
  const clearAll = () => setParams({}, { replace: true });
  return { filters, setFilter, clearAll };
}
