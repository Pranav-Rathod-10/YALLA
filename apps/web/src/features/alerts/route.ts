import type { Alert } from '@yalla/api-client';

/**
 * Where tapping an alert goes: a new request opens Manage on your trip, everything else opens
 * the trip itself. Null when the alert is not about a trip.
 */
export function alertPath(alert: Pick<Alert, 'kind' | 'trip_id'>): string | null {
  if (!alert.trip_id) return null;
  return alert.kind === 'request'
    ? `/trips/${alert.trip_id}/manage`
    : `/trips/${alert.trip_id}`;
}
