import { Minus, Plus } from 'lucide-react';

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
};

/** Number stepper that clamps at its limits (seats 1 to 3, spec 7.5). */
export function Stepper({ label, value, min, max, onChange }: Props) {
  const btn =
    'border-line bg-surface flex size-11 items-center justify-center rounded-full border disabled:opacity-40';
  return (
    <div role="group" aria-label={label} className="flex items-center gap-4">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={btn}
      >
        <Minus aria-hidden="true" className="size-5" />
      </button>
      <output aria-live="polite" className="font-display min-w-6 text-center text-2xl font-bold">
        {value}
      </output>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className={btn}
      >
        <Plus aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}
