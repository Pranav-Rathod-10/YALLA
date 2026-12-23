import { X } from 'lucide-react';

import { cn } from '@/lib/cn';

type Props = {
  label: string;
  /** When set the chip is highlighted and reads `Label: value` with a clear button. */
  value?: string;
  onClick?: () => void;
  onClear?: () => void;
};

/** Filter chip (spec 7.3): fully rounded, highlighted once it has a value. */
export function Chip({ label, value, onClick, onClear }: Props) {
  const active = Boolean(value);
  return (
    <span
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center rounded-full border text-sm font-medium',
        active
          ? 'border-transparent bg-brand-tint text-brand-deep'
          : 'border-line bg-surface text-ink',
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'min-h-11 max-w-[220px] truncate rounded-full pl-4',
          active ? 'pr-1' : 'pr-4',
        )}
      >
        {active ? `${label}: ${value}` : label}
      </button>
      {active && onClear ? (
        <button
          type="button"
          aria-label={`Clear ${label}`}
          onClick={onClear}
          className="flex size-11 items-center justify-center rounded-full"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      ) : null}
    </span>
  );
}
