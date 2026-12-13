import type { Schemas } from '@yalla/api-client';

import { SegmentedControl } from '@/components/ui/SegmentedControl';

type Joining = Schemas['Joining'];

const helper: Record<Joining, string> = {
  approval: 'Travellers send a request. You review and accept or decline each one.',
  instant: 'Anyone can join straight away until all seats are filled.',
};

type Props = { value: Joining; onChange: (value: Joining) => void };

/** Host approval or Instant join, with helper text that follows the choice (spec 7.5). */
export function JoiningField({ value, onChange }: Props) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-semibold">Joining</h2>
      <SegmentedControl<Joining>
        label="Joining"
        value={value}
        onChange={onChange}
        options={[
          { value: 'approval', label: 'Host approval' },
          { value: 'instant', label: 'Instant join' },
        ]}
      />
      <p className="text-muted text-sm">{helper[value]}</p>
    </section>
  );
}
