import { useAuth } from '@clerk/react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { Splash } from '@/features/splash/Splash';

/** Only signed-in users get past this layout; others are sent to /sign-in. */
export function RequireAuth() {
  const { isLoaded, isSignedIn } = useAuth();
  const location = useLocation();

  if (!isLoaded) return <Splash />;
  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
