import { Outlet } from 'react-router';

import { AppHeader } from '@/components/layout/AppHeader';
import { TabBar } from '@/components/layout/TabBar';
import { useDisplayName } from '@/features/auth/useDisplayName';
import { useMe } from '@/features/profile/api';
import { cityLabel } from '@/lib/api/assumed/me';

/** Header + content + floating tab bar for Home, Trips, Requests and Social (spec section 5). */
export function TabLayout() {
  const { data: me } = useMe();
  const name = useDisplayName();
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader name={name} city={cityLabel(me?.home_place)} />
      <main className="flex-1 rounded-t-[28px] bg-surface-gray pb-4">
        <Outlet />
      </main>
      <TabBar />
    </div>
  );
}
