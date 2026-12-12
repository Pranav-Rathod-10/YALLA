import { useState } from 'react';

import { cn } from '@/lib/cn';

const DAYS = 14;

type Day = { key: string; label: string; num: number };

/** Today, then weekday names with day numbers (spec 7.3). */
export function buildDays(today: Date, count = DAYS): Day[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return {
      key: d.toDateString(),
      label: i === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' }),
      num: d.getDate(),
    };
  });
}

type Props = { today?: Date };

/**
 * Horizontal date strip with a vertical month label. Currently visual only: choosing a day
 * does not filter the list yet (spec 7.3).
 */
export function DateStrip({ today = new Date() }: Props) {
  const days = buildDays(today);
  const [selected, setSelected] = useState(days[0]!.key);
  const month = today.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      <span className="text-subtle text-xs font-semibold tracking-widest [writing-mode:vertical-rl] rotate-180">
        {month}
      </span>
      <ul className="flex flex-1 gap-1 overflow-x-auto pb-1" aria-label="Dates">
        {days.map((day) => {
          const on = day.key === selected;
          return (
            <li key={day.key}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${day.label} ${day.num}`}
                onClick={() => setSelected(day.key)}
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
