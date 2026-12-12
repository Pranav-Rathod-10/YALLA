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
