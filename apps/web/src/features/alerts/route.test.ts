import { expect, it } from 'vitest';

import { alertPath } from './route';

it('sends new requests to Manage and other trip alerts to the trip', () => {
  expect(alertPath({ kind: 'request', trip_id: 't1' })).toBe('/trips/t1/manage');
  for (const kind of ['accepted', 'declined', 'query', 'new_trip'] as const) {
    expect(alertPath({ kind, trip_id: 't1' })).toBe('/trips/t1');
  }
});

it('has nowhere to go without a trip', () => {
  expect(alertPath({ kind: 'request', trip_id: null })).toBeNull();
});
