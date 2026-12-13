import { http, HttpResponse } from 'msw';

import { alerts } from '../data/alerts';
import { readAlerts } from '../state';

export const alertHandlers = [
  http.get('*/v1/me/alerts', () =>
    HttpResponse.json(
      alerts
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
