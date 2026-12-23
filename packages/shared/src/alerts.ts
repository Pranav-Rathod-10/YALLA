import type { Alert } from '@yalla/api-client';

/**
 * What tapping an alert opens: a new request opens Manage on your trip, everything else opens
 * the trip itself. Null when the alert is not about a trip.
 */
export function alertTarget(
  alert: Pick<Alert, 'kind' | 'trip_id'>,
): { screen: 'manage' | 'trip'; tripId: string } | null {
  if (!alert.trip_id) return null;
  return { screen: alert.kind === 'request' ? 'manage' : 'trip', tripId: alert.trip_id };
}
