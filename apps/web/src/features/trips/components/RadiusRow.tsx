import { cn } from '@/lib/cn';

import { RADIUS_OPTIONS } from '../filters';

type Props = {
  /** e.g. "Start within". Also names the group for screen readers. */
  label: string;
  /** Undefined means automatic: a few km in a city, more between cities. */
  value?: number;
  onChange: (km: number | undefined) => void;
};

/** How far from the chosen place a trip may start or end. */
export function RadiusRow({ label, value, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-muted w-[84px] shrink-0 text-xs font-semibold">{label} (km)</span>
      <div role="radiogroup" aria-label={label} className="flex min-w-0 flex-1 gap-1">
        {[undefined, ...RADIUS_OPTIONS].map((km) => (
          <button
            key={km ?? 'auto'}
            type="button"
            role="radio"
            aria-label={km === undefined ? 'Automatic distance' : `${km} km`}
            aria-checked={km === value}
            onClick={() => onChange(km)}
            className={cn(
              'min-h-11 min-w-0 flex-1 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors',
              km === value ? 'bg-brand text-brand-ink' : 'bg-surface text-ink border-line border',
            )}
          >
            {km ?? 'Auto'}
          </button>
        ))}
      </div>
    </div>
  );
}
