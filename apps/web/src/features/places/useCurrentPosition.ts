import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/api/query-keys';

export type LatLng = { lat: number; lng: number };

/** About 100 m: close enough for a kilometre radius without sending an exact position. */
const round = (n: number) => Math.round(n * 1000) / 1000;

function locate(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator) || !navigator.geolocation) {
      reject(new Error('Location is not available in this browser'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: round(coords.latitude), lng: round(coords.longitude) }),
      reject,
      { timeout: 10_000, maximumAge: 60_000 },
    );
  });
}

/**
 * The browser's position, asked for only while `enabled`. It stays in memory: the page URL only
 * says "Current location", so sharing a link never shares where someone is.
 */
export function useCurrentPosition(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.position,
    queryFn: locate,
    enabled,
    retry: false,
    staleTime: 5 * 60_000,
  });
}
