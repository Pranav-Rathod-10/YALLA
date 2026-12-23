import { toIsoDate } from '@yalla/shared';

import { cn } from '@/lib/cn';

const DAYS = 14;

type Day = { key: string; label: string; num: number };

/** Today, then weekday names with day numbers (spec 7.3). */
export function buildDays(today: Date, count = DAYS): Day[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return {
      key: toIsoDate(d),
      label: i === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' }),
      num: d.getDate(),
    };
  });
}

type Props = {
  today?: Date;
  /** The chosen `YYYY-MM-DD`; undefined shows trips on every day. */
  value?: string;
  onChange: (date: string | undefined) => void;
};

/**
 * Horizontal date strip with a vertical month label (spec 7.3). Tapping a day shows only that
 * day's trips; tapping it again shows every day.
 */
export function DateStrip({ today = new Date(), value, onChange }: Props) {
  const days = buildDays(today);
  const month = today.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      <span className="bg-brand-tint text-brand-deep rounded-[10px] px-1.5 py-2.5 text-xs font-bold tracking-widest [writing-mode:vertical-rl] rotate-180">
        {month}
      </span>
      <ul className="flex flex-1 gap-1 overflow-x-auto pb-1" aria-label="Dates">
        {days.map((day) => {
          const on = day.key === value;
          return (
            <li key={day.key}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${day.label} ${day.num}`}
                onClick={() => onChange(on ? undefined : day.key)}
                className="flex min-h-14 w-12 flex-col items-center gap-1 py-1 text-xs"
              >
                <span className={on ? 'text-ink font-semibold' : 'text-muted'}>{day.label}</span>
                <span
                  className={cn(
                    'font-display flex size-9 items-center justify-center rounded-full text-[15px] font-semibold',
                    on ? 'bg-brand text-brand-ink' : 'text-ink',
                  )}
                >
                  {day.num}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
