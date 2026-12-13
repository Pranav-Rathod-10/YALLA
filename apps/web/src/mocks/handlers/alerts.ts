import { http, HttpResponse } from 'msw';

import { alerts } from '../data/alerts';
import { MANAGED_TRIP_ID, managedTripSeed } from '../data/own-trips';
import { tripSeeds } from '../data/trips';
import { readAlerts } from '../state';

/**
 * The sample alerts only carry text. Here they get a trip to open: new requests are about the
 * signed-in user's own trip (so Manage works), the rest name one of the sample trips.
 */
function withTrip(alert: (typeof alerts)[number]) {
  if (alert.kind === 'request') {
    const text = alert.text.replace(/your .*$/, `your ${managedTripSeed.title}`);
    return { ...alert, text, trip_id: MANAGED_TRIP_ID };
  }
  const index = tripSeeds.findIndex((s) => alert.text.includes(s.title));
  return { ...alert, trip_id: index >= 0 ? `trip-${index}` : null };
}

export const alertHandlers = [
  http.get('*/v1/me/alerts', () =>
    HttpResponse.json(
      alerts
        .map(withTrip)
        .map((a) => ({ ...a, read_at: readAlerts.get(a.id) ?? a.read_at }))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    ),
  ),
  http.post('*/v1/me/alerts/read', () => {
    const now = new Date().toISOString();
    for (const a of alerts) if (!readAlerts.has(a.id) && !a.read_at) readAlerts.set(a.id, now);
    return new HttpResponse(null, { status: 204 });
  }),
];
