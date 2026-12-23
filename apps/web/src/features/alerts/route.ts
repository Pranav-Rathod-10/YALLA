import type { Alert } from '@yalla/api-client';
import { alertTarget } from '@yalla/shared';

/** The page an alert opens, or null when it is not about a trip. */
export function alertPath(alert: Pick<Alert, 'kind' | 'trip_id'>): string | null {
  const target = alertTarget(alert);
  if (!target) return null;
  return target.screen === 'manage' ? `/trips/${target.tripId}/manage` : `/trips/${target.tripId}`;
}
