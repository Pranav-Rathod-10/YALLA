import { Card } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Stepper';

import { MAX_SEATS, MIN_SEATS } from '../form';

type Props = { value: number; onChange: (seats: number) => void };

/** Seats available stepper (1 to 3) with a live hint (spec 7.5). */
export function SeatsField({ value, onChange }: Props) {
  return (
    <Card variant="outlined" className="flex flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Seats available</h2>
        <Stepper label="seats" value={value} min={MIN_SEATS} max={MAX_SEATS} onChange={onChange} />
      </div>
      <p className="text-muted text-sm">You + {value} will be sitting in the cab</p>
      <p className="text-subtle text-xs">Maximum {MAX_SEATS} seats per cab.</p>
    </Card>
  );
}
