import { expect, it } from 'vitest';

import { filtersFromParams, toTripsQuery, withFilters } from './filters';

it('reads filters from the query string', () => {
  const f = filtersFromParams(new URLSearchParams('to=Gokarna&from=Margao&time=360'));
  expect(f).toEqual({ to: 'Gokarna', from: 'Margao', timeMin: 360 });
});

it('ignores bad or out-of-range time values', () => {
  expect(filtersFromParams(new URLSearchParams('time=abc')).timeMin).toBeUndefined();
  expect(filtersFromParams(new URLSearchParams('time=1440')).timeMin).toBeUndefined();
  expect(filtersFromParams(new URLSearchParams('time=-5')).timeMin).toBeUndefined();
});

it('sets and clears one filter without touching the others', () => {
  const start = new URLSearchParams('to=Gokarna&time=360');
  const set = withFilters(start, { from: 'Panjim' });
  expect(set.toString()).toBe('to=Gokarna&time=360&from=Panjim');
  const cleared = withFilters(set, { to: undefined });
  expect(cleared.toString()).toBe('time=360&from=Panjim');
});

it('keeps the place and both radii in the URL, and drops a radius we do not offer', () => {
  const next = withFilters(new URLSearchParams(), {
    from: 'Baner',
    fromId: 'p1',
    fromKm: 5,
    toKm: 25,
  });
  expect(next.toString()).toBe('from=Baner&from_id=p1&from_km=5&to_km=25');
  expect(filtersFromParams(next)).toMatchObject({ fromId: 'p1', fromKm: 5, toKm: 25 });
  expect(filtersFromParams(new URLSearchParams('from_km=999')).fromKm).toBeUndefined();
});

it('searches each end around its own place with its own radius, left to the API until picked', () => {
  expect(
    toTripsQuery({ from: 'Baner', fromId: 'p1', fromKm: 1, to: 'Hinjewadi', toId: 'p2' }),
  ).toEqual({ from_place_id: 'p1', from_radius_km: 1, to_place_id: 'p2' });
});

it('searches around the current position', () => {
  expect(toTripsQuery({ from: 'Current location' }, { lat: 18.56, lng: 73.78 })).toEqual({
    from_near: '18.56,73.78',
  });
});

it('falls back to matching the name when there is no place', () => {
  expect(toTripsQuery({ from: 'Panjim', timeMin: 360 })).toEqual({ from: 'Panjim', time_min: 360 });
});

it('filters by day and ignores a broken date', () => {
  expect(toTripsQuery({ date: '2026-12-25' })).toEqual({ date: '2026-12-25' });
  expect(filtersFromParams(new URLSearchParams('date=2026-12-25')).date).toBe('2026-12-25');
  expect(filtersFromParams(new URLSearchParams('date=tomorrow')).date).toBeUndefined();
});
