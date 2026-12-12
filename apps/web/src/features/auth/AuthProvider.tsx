import { ClerkProvider } from '@clerk/react';
import { Outlet, useNavigate } from 'react-router';

import { env } from '@/lib/env';

import { buildAppearance } from './appearance';
import { ClerkMissing } from './ClerkMissing';
import { TokenBridge } from './TokenBridge';

/** Route layout that makes Clerk available to every screen below it. */
export function AuthProvider() {
  const navigate = useNavigate();
  const publishableKey = env.clerkPublishableKey;

  if (!publishableKey) return <ClerkMissing />;

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={buildAppearance()}
      routerPush={(to) => void navigate(to)}
      routerReplace={(to) => void navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/sign-in"
    >
      <TokenBridge />
      <Outlet />
    </ClerkProvider>
  );
}
