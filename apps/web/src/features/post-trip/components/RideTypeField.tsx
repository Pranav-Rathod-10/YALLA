import type { Schemas } from '@yalla/api-client';

import { SegmentedControl } from '@/components/ui/SegmentedControl';

type RideType = Schemas['RideType'];

const helper: Record<RideType, string> = {
  cab: 'You book a cab, and everyone splits the fare.',
  own_car: 'You are driving anyway, and riders share the cost of the trip.',
};

type Props = { value: RideType; onChange: (value: RideType) => void };

/** A shared cab, or seats in the host's own car (YAL-076). */
export function RideTypeField({ value, onChange }: Props) {
  return (
    <section className="flex flex-col gap-2">
      <SegmentedControl<RideType>
        label="Ride type"
        value={value}
        onChange={onChange}
        options={[
          { value: 'cab', label: 'Share a cab' },
          { value: 'own_car', label: 'My own car' },
        ]}
      />
      <p className="text-muted text-sm">{helper[value]}</p>
    </section>
  );
}
