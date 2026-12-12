import { CURRENT_LOCATION } from '@/features/places/LocationSheet';

/** Active Trips filters (spec 7.3). Empty values mean "not filtering". */
export type TripFilters = {
  /** Destination text, matched against the trip's `to`. */
  to?: string;
  /** Start point text, matched against the trip's `from`. */
  from?: string;
  /** Minutes since midnight; trips within an hour of it are shown. */
  timeMin?: number;
};

/** "Current location" is treated as no text filter until real matching exists (spec 7.3). */
export const textFilter = (value: string | undefined): string | undefined =>
  value && value !== CURRENT_LOCATION ? value : undefined;

/** Reads the filters from the URL so they survive reloads and can be shared. */
export function filtersFromParams(params: URLSearchParams): TripFilters {
  const time = params.get('time');
  const timeMin = time !== null && /^\d+$/.test(time) ? Number(time) : undefined;
  return {
    to: params.get('to') || undefined,
    from: params.get('from') || undefined,
    timeMin: timeMin !== undefined && timeMin < 1440 ? timeMin : undefined,
  };
}

const paramNames = { to: 'to', from: 'from', timeMin: 'time' } as const;

/** Returns new params with one filter set (or removed when `value` is undefined). */
export function withFilter(
  params: URLSearchParams,
  key: keyof TripFilters,
  value: string | number | undefined,
): URLSearchParams {
  const next = new URLSearchParams(params);
  if (value === undefined || value === '') next.delete(paramNames[key]);
  else next.set(paramNames[key], String(value));
  return next;
}
