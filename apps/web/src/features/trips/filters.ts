import type { paths, Schemas } from '@yalla/api-client';

import { CURRENT_LOCATION } from '@/features/places/LocationSheet';
import type { LatLng } from '@/features/places/useCurrentPosition';

/** Active Trips filters (spec 7.3). Empty values mean "not filtering". */
export type TripFilters = {
  /** Destination name, shown on the chip. Also the text filter when there is no `toId`. */
  to?: string;
  /** Destination place; trips ending within `toKm` of it match. */
  toId?: string;
  /** Start point name, or "Current location". */
  from?: string;
  /** Start place; trips starting within `fromKm` of it match. */
  fromId?: string;
  /** End radius in km. */
  toKm?: number;
  /** Start radius in km. */
  fromKm?: number;
  /** Minutes since midnight; trips within an hour of it are shown. */
  timeMin?: number;
  /** `YYYY-MM-DD`: only trips leaving that day. */
  date?: string;
  /** Only shared cabs, or only seats in someone's own car. */
  kind?: Schemas['RideType'];
};

export type TripsQuery = NonNullable<paths['/v1/trips']['get']['parameters']['query']>;

/** Search radius choices in km. Until one is picked the API chooses: wider between cities. */
export const RADIUS_OPTIONS = [1, 3, 5, 10, 25] as const;

export type End = 'from' | 'to';

/** True when this end is a real point on the map, so a radius around it makes sense. */
export const hasPoint = (filters: TripFilters, end: End): boolean =>
  Boolean(end === 'from' ? filters.fromId : filters.toId) || filters[end] === CURRENT_LOCATION;

export const usesCurrentLocation = (filters: TripFilters): boolean =>
  filters.from === CURRENT_LOCATION || filters.to === CURRENT_LOCATION;

/** Turns the filters into the API query. `position` is needed only for "Current location". */
export function toTripsQuery(filters: TripFilters, position?: LatLng): TripsQuery {
  const query: TripsQuery = {};
  const near = position && `${position.lat},${position.lng}`;
  if (filters.fromId) query.from_place_id = filters.fromId;
  else if (filters.from === CURRENT_LOCATION) query.from_near = near;
  else if (filters.from) query.from = filters.from;
  if (filters.toId) query.to_place_id = filters.toId;
  else if (filters.to === CURRENT_LOCATION) query.to_near = near;
  else if (filters.to) query.to = filters.to;
  if (hasPoint(filters, 'from') && filters.fromKm) query.from_radius_km = filters.fromKm;
  if (hasPoint(filters, 'to') && filters.toKm) query.to_radius_km = filters.toKm;
  if (filters.kind) query.ride_type = filters.kind;
  if (filters.date) query.date = filters.date;
  if (filters.timeMin !== undefined) query.time_min = filters.timeMin;
  return query;
}

const paramNames = {
  to: 'to',
  toId: 'to_id',
  toKm: 'to_km',
  from: 'from',
  fromId: 'from_id',
  fromKm: 'from_km',
  timeMin: 'time',
  date: 'date',
  kind: 'kind',
} as const;

const radius = (raw: string | null): number | undefined =>
  RADIUS_OPTIONS.find((km) => String(km) === raw);

/** Reads the filters from the URL so they survive reloads and can be shared. */
export function filtersFromParams(params: URLSearchParams): TripFilters {
  const kind = params.get('kind');
  const date = params.get('date');
  const time = params.get('time');
  const timeMin = time !== null && /^\d+$/.test(time) ? Number(time) : undefined;
  return {
    to: params.get('to') || undefined,
    toId: params.get('to_id') || undefined,
    toKm: radius(params.get('to_km')),
    from: params.get('from') || undefined,
    fromId: params.get('from_id') || undefined,
    fromKm: radius(params.get('from_km')),
    date: date !== null && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined,
    kind: kind === 'cab' || kind === 'own_car' ? kind : undefined,
    timeMin: timeMin !== undefined && timeMin < 1440 ? timeMin : undefined,
  };
}

/** Returns new params with some filters set, or removed where the value is undefined. */
export function withFilters(params: URLSearchParams, patch: TripFilters): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of Object.keys(patch) as (keyof TripFilters)[]) {
    const value = patch[key];
    if (value === undefined || value === '') next.delete(paramNames[key]);
    else next.set(paramNames[key], String(value));
  }
  return next;
}
