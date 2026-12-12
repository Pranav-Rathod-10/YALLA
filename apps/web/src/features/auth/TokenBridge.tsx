import { useAuth } from '@clerk/react';
import { useEffect } from 'react';

import { setTokenGetter } from '@/lib/api/client';

/**
 * Registers Clerk's session token with the API client so every request carries
 * `Authorization: Bearer <token>`. Renders nothing.
 */
export function TokenBridge() {
  const { getToken } = useAuth();

  useEffect(() => {
    setTokenGetter(() => getToken());
    return () => setTokenGetter(() => null);
  }, [getToken]);

  return null;
}
