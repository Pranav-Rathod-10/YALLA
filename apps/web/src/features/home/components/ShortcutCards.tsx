import { Car, Inbox, Music, PlusCircle, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

import { Card } from '@/components/ui/Card';

const shortcuts: { to: string; title: string; line: string; icon: LucideIcon }[] = [
  { to: '/trips', title: 'Trips', line: 'Find trips. Join the ride', icon: Car },
  { to: '/requests', title: 'Requests', line: 'Track your requests', icon: Inbox },
  { to: '/post-trip', title: 'Post a trip', line: 'Plan it. Post it.', icon: PlusCircle },
  { to: '/social', title: 'Social', line: 'Rides to big concerts.', icon: Music },
];

/** 2 by 2 grid of shortcut cards to the four destinations (spec 7.2). */
export function ShortcutCards() {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {shortcuts.map(({ to, title, line, icon: Icon }) => (
        <li key={to}>
          <Link to={to} className="block rounded-[18px]">
            <Card className="relative flex h-[132px] flex-col p-3.5">
              <span className="font-display text-[15px] font-bold tracking-wide uppercase">
                {title}
              </span>
              <span className="text-muted mt-1 text-[13px]">{line}</span>
              <Icon
                aria-hidden="true"
                className="text-brand absolute right-3 bottom-3 size-10"
                strokeWidth={1.5}
              />
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
