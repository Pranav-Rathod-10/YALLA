import { avatarColor, initial } from '@yalla/shared';

import { cn } from '@/lib/cn';

const sizes = { sm: 'size-7 text-xs', md: 'size-11 text-lg', lg: 'size-[92px] text-4xl' } as const;

type Props = {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
  /** Your own avatar stays green, as in the prototype. */
  own?: boolean;
};

/** Circle with the person's initial (photos come later). */
export function Avatar({ name, size = 'md', className, own }: Props) {
  return (
    <span
      role="img"
      aria-label={name || 'Traveller'}
      style={own ? undefined : { backgroundColor: avatarColor(name) }}
      className={cn(
        'font-display inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        own ? 'bg-brand-tint text-brand-deep' : 'text-brand-ink',
        sizes[size],
        className,
      )}
    >
      {initial(name)}
    </span>
  );
}
