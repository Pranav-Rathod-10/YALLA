import type { ButtonHTMLAttributes } from 'react';

import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'danger';

const variants: Record<Variant, string> = {
  primary: 'bg-brand text-brand-ink active:bg-brand-pressed disabled:opacity-50',
  secondary: 'bg-surface text-ink border border-line active:bg-surface-gray disabled:opacity-50',
  danger:
    'bg-surface text-danger border border-danger-line active:bg-surface-gray disabled:opacity-50',
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  /** Stretch to the full width of the container. */
  block?: boolean;
};

/** Primary action button: 14px radius, 48px high, 16px semibold text (spec section 4). */
export function Button({
  variant = 'primary',
  block,
  className,
  type = 'button',
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex min-h-12 items-center justify-center gap-2 rounded-[14px] px-6 text-base font-semibold',
        'transition-colors disabled:cursor-not-allowed',
        variants[variant],
        block && 'w-full',
        className,
      )}
      {...props}
    />
  );
}
