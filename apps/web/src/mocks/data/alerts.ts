import type { Alert } from '@yalla/api-client';

import { istInstant } from './time';
import { byName } from './users';

const a = (id: number, who: string, kind: Alert['kind'], text: string, day: number): Alert => ({
  id: `alert-${id}`,
  actor: byName(who),
  kind,
  text,
  trip_id: null,
  read_at: null,
  created_at: istInstant(day, 600),
});

// Spec section 11 alerts.
export const alerts: Alert[] = [
  a(0, 'Mary N', 'request', 'requested to join your Gokarna Weekend Road Trip', -1),
  a(1, 'Jake S', 'accepted', 'accepted your request for Dudhsagar Falls Day Trip', -1),
  a(2, 'Kevin J', 'request', 'requested to join your Gokarna Weekend Road Trip', -3),
  a(3, 'Sarah K', 'query', 'sent you a query about North Goa Beach Hopping', -3),
  a(4, 'David P', 'declined', 'declined your request for Hampi 3-Day Trip', -4),
  a(5, 'Daniel R', 'new_trip', 'posted a new trip: Hampi 3-Day Trip', -5),
  a(6, 'Anna M', 'request', 'requested to join your Gokarna Weekend Road Trip', -5),
];
