import type { Schemas } from '@yalla/api-client';

import { Card } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Stepper';

import { MAX_SEATS, MIN_SEATS } from '@yalla/shared';

type Props = { rideType?: Schemas['RideType']; value: number; onChange: (seats: number) => void };

/** Seats available stepper (1 to 3 in a cab, up to 6 in a car) with a live hint (spec 7.5). */
export function SeatsField({ rideType = 'cab', value, onChange }: Props) {
  const max = MAX_SEATS[rideType];
  const noun = rideType === 'cab' ? 'cab' : 'car';
  return (
    <Card variant="outlined" className="flex flex-col gap-2 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Seats available</h2>
        <Stepper label="seats" value={value} min={MIN_SEATS} max={max} onChange={onChange} />
      </div>
      <p className="text-muted text-sm">
        You + {value} will be sitting in the {noun}
      </p>
      <p className="text-subtle text-xs">
        Maximum {max} seats per {noun}.
      </p>
    </Card>
  );
}
