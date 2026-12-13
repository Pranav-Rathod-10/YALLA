import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { fromIsoDate, longDay, monthGrid, toIsoDate } from '@/lib/calendar';
import { cn } from '@/lib/cn';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Currently chosen date, `YYYY-MM-DD`. */
  value: string | null;
  /** Overridable for tests; defaults to now. */
  today?: Date;
  onDone: (date: string) => void;
};

/** Select date sheet (spec 8.2): month calendar, past days disabled. */
export function DateSheet({ open, onOpenChange, value, today, onDone }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Select date" size="half">
      <CalendarForm
        value={value}
        today={today}
        onDone={(d) => {
          onDone(d);
          onOpenChange(false);
        }}
      />
    </Sheet>
  );
}

const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function CalendarForm({
  value,
  today = new Date(),
  onDone,
}: {
  value: string | null;
  today?: Date;
  onDone: (date: string) => void;
}) {
  const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const start = value ? fromIsoDate(value) : midnight;
  const [view, setView] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const [selected, setSelected] = useState<string | null>(value);

  const monthName = new Date(view.y, view.m, 1).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
  const atCurrentMonth = view.y === midnight.getFullYear() && view.m === midnight.getMonth();
  const shift = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          disabled={atCurrentMonth}
          onClick={() => shift(-1)}
          className="flex size-11 items-center justify-center disabled:opacity-30"
        >
          <ChevronLeft aria-hidden="true" className="size-6" />
        </button>
        <p aria-live="polite" className="font-display text-lg font-semibold">
          {monthName}
        </p>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => shift(1)}
          className="flex size-11 items-center justify-center"
        >
          <ChevronRight aria-hidden="true" className="size-6" />
        </button>
      </div>

      <div role="group" aria-label={monthName} className="grid grid-cols-7 gap-y-1 text-center">
        {weekdays.map((d, i) => (
          <span key={i} aria-hidden="true" className="text-subtle text-xs font-semibold">
            {d}
          </span>
        ))}
        {monthGrid(view.y, view.m)
          .flat()
          .map((day, i) => {
            if (!day) return <span key={i} />;
            const iso = toIsoDate(day);
            const past = day < midnight;
            const isToday = day.getTime() === midnight.getTime();
            const on = iso === selected;
            return (
              <button
                key={i}
                type="button"
                disabled={past}
                aria-label={longDay(day)}
                aria-pressed={on}
                onClick={() => setSelected(iso)}
                className={cn(
                  'mx-auto flex size-11 items-center justify-center rounded-full text-[15px]',
                  past && 'text-subtle/50',
                  isToday && !on && 'ring-brand ring-2',
                  on && 'bg-brand text-brand-ink font-semibold',
                )}
              >
                {day.getDate()}
              </button>
            );
          })}
      </div>

      <p className="text-muted text-center text-sm">
        {selected ? `Selected: ${longDay(fromIsoDate(selected))}` : 'Pick a day'}
      </p>
      <Button block disabled={!selected} onClick={() => selected && onDone(selected)}>
        Done
      </Button>
    </div>
  );
}
