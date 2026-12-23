import { cn } from '@/lib/cn';

/** Pulsing placeholder block shown while data loads. Size it with className. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('bg-line animate-pulse rounded-xl', className)} />;
}
