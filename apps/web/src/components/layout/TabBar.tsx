import { Car, House, Inbox, Music, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';

import { cn } from '@/lib/cn';

const tabs: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/trips', label: 'Trips', icon: Car },
  { to: '/requests', label: 'Requests', icon: Inbox },
  { to: '/social', label: 'Social', icon: Music },
];

/** Floating pill tab bar (spec section 4): 68 high, 14 inset, 22 above the bottom edge. */
export function TabBar() {
  return (
    <nav
      aria-label="Main"
      className="sticky bottom-[calc(22px+env(safe-area-inset-bottom))] z-20 mx-[14px] mt-6 flex h-[68px] items-center justify-around rounded-full bg-surface/80 px-2 shadow-[0_8px_24px_rgb(0_0_0/0.12)] backdrop-blur-md"
    >
      {tabs.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 min-w-16 flex-col items-center justify-center gap-0.5 rounded-full px-4 py-1.5 text-xs font-semibold',
              isActive ? 'bg-brand-tint text-brand' : 'text-muted',
            )
          }
        >
          <Icon aria-hidden="true" className="size-6" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
