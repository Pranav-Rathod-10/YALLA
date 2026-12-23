import { useUser } from '@clerk/react';

import { useMe } from '@/features/profile/api';

/**
 * Name to greet the user with. Clerk's profile wins (it is what they signed up with),
 * then the API profile. Returns undefined while both are loading.
 */
export function useDisplayName(): string | undefined {
  const { user } = useUser();
  const { data: me } = useMe();

  const email = user?.primaryEmailAddress?.emailAddress;
  return user?.fullName?.trim() || user?.username || email?.split('@')[0] || me?.name;
}
