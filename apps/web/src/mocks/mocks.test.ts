import { describe, expect, it } from 'vitest';

import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/errors';

import { alerts } from './data/alerts';
import { events } from './data/events';
import { places } from './data/places';
import { receivedRequests, sentRequests } from './data/requests';
import { initialTrips } from './data/trips';

describe('spec sample data', () => {
  it('has the spec section 11 counts', () => {
    expect(places).toHaveLength(17);
    expect(initialTrips()).toHaveLength(8);
    expect(events).toHaveLength(3);
    expect(alerts).toHaveLength(7);
    expect(sentRequests).toHaveLength(3);
    expect(receivedRequests).toHaveLength(3);
  });

  it('keeps seats consistent: seats_left = passenger_seats - seats_taken', () => {
    for (const t of initialTrips()) {
      expect(t.seats_left).toBe(t.passenger_seats - t.seats_taken);
      expect(t.passenger_seats).toBeLessThanOrEqual(3);
    }
  });

  it('only the beach hopping trip is females only', () => {
    const female = initialTrips().filter((t) => t.females_only);
    expect(female.map((t) => t.title)).toEqual(['North Goa Beach Hopping']);
  });

  it('puts every trip in the future with a window end after its start', () => {
    for (const t of initialTrips()) {
      expect(new Date(t.departs_at).getTime()).toBeGreaterThan(Date.now() - 60_000);
      expect(new Date(t.window_ends_at).getTime()).toBeGreaterThan(
        new Date(t.departs_at).getTime(),
      );
    }
  });
});

describe('msw handlers', () => {
  it('serves the current user through the api client', async () => {
    const me = unwrap(await api.GET('/v1/me'));
    expect(me.name).toBe('Pranav Rathod');
  });
});
