import { expect, it } from 'vitest';

import { filtersFromParams, textFilter, withFilter } from './filters';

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
  const set = withFilter(start, 'from', 'Panjim');
  expect(set.toString()).toBe('to=Gokarna&time=360&from=Panjim');
  const cleared = withFilter(set, 'to', undefined);
  expect(cleared.toString()).toBe('time=360&from=Panjim');
});

it('treats Current location as no text filter', () => {
  expect(textFilter('Current location')).toBeUndefined();
  expect(textFilter('Panjim')).toBe('Panjim');
  expect(textFilter(undefined)).toBeUndefined();
});
