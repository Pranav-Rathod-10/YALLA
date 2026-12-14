import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { fromStartMin, toStartMin, windowText, type Meridiem } from '@/lib/departure';

export type Departure = { startMin: number; windowMin: 15 | 30; text: string };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `filter` is used on Trips: no window choice, and the preview describes the filter. */
  mode?: 'post' | 'filter';
  /** Starting values; defaults to 6:00 PM with a 30 minute window. */
  initialStartMin?: number;
  /** Starting window length; defaults to 30. */
  initialWindowMin?: 15 | 30;
  onDone: (departure: Departure) => void;
};

/** Departure window sheet (spec 8.3). */
export function DepartureSheet({
  open,
  onOpenChange,
  mode = 'post',
  initialStartMin,
  initialWindowMin,
  onDone,
}: Props) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === 'filter' ? 'Filter by departure time' : 'Departure window'}
      size="half"
    >
      <DepartureForm
        mode={mode}
        initialStartMin={initialStartMin}
        initialWindowMin={initialWindowMin}
        onDone={(d) => {
          onDone(d);
          onOpenChange(false);
        }}
      />
    </Sheet>
  );
}

function Column({
  label,
  value,
  onUp,
  onDown,
}: {
  label: string;
  value: string;
  onUp: () => void;
  onDown: () => void;
}) {
  return (
    <div className="flex flex-col items-center">
      <button type="button" aria-label={`Increase ${label}`} onClick={onUp} className="size-11">
        <ChevronUp aria-hidden="true" className="mx-auto size-6" />
      </button>
      <output
        aria-label={label}
        className="font-display w-16 text-center text-[34px] font-semibold"
      >
        {value}
      </output>
      <button type="button" aria-label={`Decrease ${label}`} onClick={onDown} className="size-11">
        <ChevronDown aria-hidden="true" className="mx-auto size-6" />
      </button>
    </div>
  );
}

function DepartureForm({
  mode,
  initialStartMin = 18 * 60,
  initialWindowMin = 30,
  onDone,
}: {
  mode: 'post' | 'filter';
  initialStartMin?: number;
  initialWindowMin?: 15 | 30;
  onDone: (d: Departure) => void;
}) {
  const initial = fromStartMin(initialStartMin);
  const [hour, setHour] = useState(initial.hour12);
  const [minute, setMinute] = useState(initial.minute - (initial.minute % 5));
  const [meridiem, setMeridiem] = useState<Meridiem>(initial.meridiem);
  const [windowMin, setWindowMin] = useState<15 | 30>(initialWindowMin);

  const startMin = toStartMin(hour, minute, meridiem);
  const range = windowText(startMin, windowMin);

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="flex items-center justify-center gap-3">
        <Column
          label="hour"
          value={String(hour)}
          onUp={() => setHour((h) => (h % 12) + 1)}
          onDown={() => setHour((h) => ((h + 10) % 12) + 1)}
        />
        <span className="font-display text-[34px] font-semibold">:</span>
        <Column
          label="minutes"
          value={String(minute).padStart(2, '0')}
          onUp={() => setMinute((m) => (m + 5) % 60)}
          onDown={() => setMinute((m) => (m + 55) % 60)}
        />
        <Column
          label="AM or PM"
          value={meridiem}
          onUp={() => setMeridiem((m) => (m === 'AM' ? 'PM' : 'AM'))}
          onDown={() => setMeridiem((m) => (m === 'AM' ? 'PM' : 'AM'))}
        />
      </div>

      {mode === 'post' ? (
        <div className="flex flex-col gap-2">
          <SegmentedControl
            label="Window"
            value={String(windowMin)}
            onChange={(v) => setWindowMin(v === '15' ? 15 : 30)}
            options={[
              { value: '15', label: '15 min' },
              { value: '30', label: '30 min' },
            ]}
          />
          <p className="text-muted text-xs">Maximum window is 30 minutes.</p>
        </div>
      ) : null}

      <p className="bg-surface-gray rounded-[14px] p-3 text-center text-sm" data-testid="preview">
        {mode === 'filter'
          ? `Showing trips leaving within an hour of ${range}`
          : `Travellers should arrive within ${range}`}
      </p>

      <Button block onClick={() => onDone({ startMin, windowMin, text: range })}>
        Done
      </Button>
    </div>
  );
}
