import { cn } from '@/lib/cn';

const sizes = { sm: 'size-7 text-xs', md: 'size-11 text-lg', lg: 'size-[92px] text-4xl' } as const;

type Props = {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
};

/** Circle with the person's initial (photos come later). */
export function Avatar({ name, size = 'md', className }: Props) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'bg-brand-tint text-brand-deep font-display inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        sizes[size],
        className,
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
