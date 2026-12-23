import { homeCards } from '@yalla/shared';
import { Link } from 'react-router';

import { Art } from '@/components/ui/Art';
import { Card } from '@/components/ui/Card';

/** 2 by 2 grid of shortcut cards to the four destinations (spec 7.2). */
export function ShortcutCards() {
  return (
    <ul className="grid grid-cols-2 gap-3.5">
      {homeCards.map(({ to, title, line, art }) => (
        <li key={to}>
          <Link to={to} className="block rounded-[18px]">
            <Card className="relative flex h-[150px] flex-col overflow-hidden px-4 py-[18px]">
              <span className="font-display text-[15px] font-bold tracking-wide uppercase">
                {title}
              </span>
              <span className="text-muted mt-1 max-w-[90px] text-[13px] leading-snug">{line}</span>
              <Art name={art} className="absolute right-0 bottom-0 h-[100px] w-[110px]" />
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
