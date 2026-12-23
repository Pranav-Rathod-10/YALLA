import { expect, it } from 'vitest';

import type { TripDetailView } from '@/lib/api/types';

import { tripToIcs } from './ics';

it('writes the departure window in UTC and escapes special characters', () => {
  const ics = tripToIcs(
    {
      id: 't1',
      title: 'Beach, then dinner; bring cash',
      pickup: 'Gate 2',
      departs_at: '2026-12-24T09:00:00+05:30',
      window_ends_at: '2026-12-24T09:30:00+05:30',
      from_place: { name: 'Panjim' },
      to_place: { name: 'Anjuna' },
    } as TripDetailView,
    '2026-12-23T00:00:00.000Z',
  );
  expect(ics.split('\r\n')).toEqual(
    expect.arrayContaining([
      'DTSTAMP:20261223T000000Z',
      'DTSTART:20261224T033000Z',
      'DTEND:20261224T040000Z',
      'SUMMARY:Beach\\, then dinner\\; bring cash',
      'DESCRIPTION:Panjim to Anjuna',
    ]),
  );
});
