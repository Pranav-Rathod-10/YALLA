import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type Tone = 'time' | 'tag' | 'female' | 'warn' | 'host';

const tones: Record<Tone, string> = {
  time: 'bg-time-pill text-brand-ink',
  tag: 'bg-surface-gray text-muted',
  female: 'bg-female-bg text-female-ink',
  warn: 'bg-warn-fill text-warn-ink',
  host: 'bg-time-pill/10 text-time-pill',
};

/** Small fully rounded label: date pill, tag, Females only, low-seat badge, Host. */
export function Pill({ tone = 'tag', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
