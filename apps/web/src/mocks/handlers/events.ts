import { http, HttpResponse } from 'msw';

import { events } from '../data/events';

export const eventHandlers = [
  http.get('*/v1/events', ({ request }) => {
    const city = new URL(request.url).searchParams.get('city');
    return HttpResponse.json(events.filter((e) => !city || e.venue.city === city));
  }),
];
