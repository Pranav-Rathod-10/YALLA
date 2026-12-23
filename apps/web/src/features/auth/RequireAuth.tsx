import { useAuth } from '@clerk/react';
import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { Splash } from '@/features/splash/Splash';

import { AuthLoadFailed } from './AuthLoadFailed';

/** How long to wait for Clerk to load before showing an error instead of the splash. */
export const AUTH_LOAD_TIMEOUT_MS = 10_000;

/** Only signed-in users get past this layout; others are sent to /sign-in. */
export function RequireAuth() {
  const { isLoaded, isSignedIn } = useAuth();
  const location = useLocation();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (isLoaded) return;
    const id = window.setTimeout(() => setTimedOut(true), AUTH_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, [isLoaded]);

  if (!isLoaded) return timedOut ? <AuthLoadFailed /> : <Splash />;
  if (!isSignedIn) {
    // Clerk reads `redirect_url` and also carries it over to sign-up, so a shared link still
    // opens its trip after signing in.
    const back = location.pathname + location.search;
    const query = back === '/' ? '' : `?${new URLSearchParams({ redirect_url: back }).toString()}`;
    return <Navigate to={`/sign-in${query}`} replace />;
  }
  return <Outlet />;
}
