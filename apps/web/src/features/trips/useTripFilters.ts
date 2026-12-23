import { useSearchParams } from 'react-router';

import { filtersFromParams, withFilters, type TripFilters } from './filters';

/** Trips filters stored in the URL query string. */
export function useTripFilters() {
  const [params, setParams] = useSearchParams();
  const filters = filtersFromParams(params);
  const setFilters = (patch: TripFilters) =>
    setParams((prev) => withFilters(prev, patch), { replace: true });
  const clearAll = () => setParams({}, { replace: true });
  return { filters, setFilters, clearAll };
}
