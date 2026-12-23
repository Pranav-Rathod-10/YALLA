import type { Event } from '@yalla/api-client';

import { placeByName } from './places';
import { istInstant } from './time';

// Spec section 11 concerts. Candolim Live has no sample rides on purpose.
export const events: Event[] = [
  {
    id: 'event-0',
    name: 'Sunset Beats Festival',
    venue: placeByName('Vagator'),
    starts_at: istInstant(1, 1020),
    image_url: null,
  },
  {
    id: 'event-1',
    name: 'Electro Dunes Night',
    venue: placeByName('Anjuna'),
    starts_at: istInstant(7, 1200),
    image_url: null,
  },
  {
    id: 'event-2',
    name: 'Candolim Live',
    venue: placeByName('Candolim'),
    starts_at: istInstant(8, 1080),
    image_url: null,
  },
];
