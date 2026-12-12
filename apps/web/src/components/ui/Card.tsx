import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

type Props = HTMLAttributes<HTMLDivElement> & {
  /** `soft` for cards on gray pages (shadow), `outlined` for cards on white (1px border). */
  variant?: 'soft' | 'outlined';
};

export function Card({ variant = 'soft', className, ...props }: Props) {
  return (
    <div
      className={cn(
        'rounded-[18px] bg-surface',
        variant === 'soft' ? 'shadow-card' : 'border border-line',
        className,
      )}
      {...props}
    />
  );
}
