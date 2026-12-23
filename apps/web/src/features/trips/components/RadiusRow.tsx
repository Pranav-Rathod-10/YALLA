import { cn } from '@/lib/cn';

import { DEFAULT_RADIUS_KM, RADIUS_OPTIONS } from '../filters';

type Props = {
  /** e.g. "Start within". Also names the group for screen readers. */
  label: string;
  value?: number;
  onChange: (km: number) => void;
};

/** How far from the chosen place a trip may start or end. */
export function RadiusRow({ label, value = DEFAULT_RADIUS_KM, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted w-[84px] shrink-0 text-xs font-semibold">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex min-w-0 flex-1 gap-1">
        {RADIUS_OPTIONS.map((km) => (
          <button
            key={km}
            type="button"
            role="radio"
            aria-checked={km === value}
            onClick={() => onChange(km)}
            className={cn(
              'min-h-11 min-w-0 flex-1 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors',
              km === value ? 'bg-brand text-brand-ink' : 'bg-surface text-ink border-line border',
            )}
          >
            {km} km
          </button>
        ))}
      </div>
    </div>
  );
}
