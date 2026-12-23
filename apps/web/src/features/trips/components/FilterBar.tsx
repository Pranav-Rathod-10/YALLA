import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';

import { Chip } from '@/components/ui/Chip';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { DepartureSheet } from '@/components/ui/DepartureSheet';
import { windowText } from '@/lib/departure';
import { LocationSheet } from '@/features/places/LocationSheet';

import { hasPoint, type TripFilters } from '../filters';
import { RadiusRow } from './RadiusRow';

type Props = {
  filters: TripFilters;
  onChange: (patch: TripFilters) => void;
};

/** "Filter by" row with Destination, Start point and Departure time chips (spec 7.3). */
export function FilterBar({ filters, onChange }: Props) {
  const [sheet, setSheet] = useState<'to' | 'from' | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);

  return (
    <div>
      <div className="mb-3">
        <SegmentedControl
          label="Ride type"
          value={filters.kind ?? 'all'}
          onChange={(kind) => onChange({ kind: kind === 'all' ? undefined : kind })}
          options={[
            { value: 'all', label: 'All' },
            { value: 'cab', label: 'Cabs' },
            { value: 'own_car', label: 'Cars' },
          ]}
        />
      </div>
      <p className="text-muted mb-2 flex items-center gap-1.5 text-xs font-semibold">
        <SlidersHorizontal aria-hidden="true" className="size-4" />
        Filter by
      </p>
      <div className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] pb-1">
        <Chip
          label="Destination"
          value={filters.to}
          onClick={() => setSheet('to')}
          onClear={() => onChange({ to: undefined, toId: undefined, toKm: undefined })}
        />
        <Chip
          label="Start point"
          value={filters.from}
          onClick={() => setSheet('from')}
          onClear={() => onChange({ from: undefined, fromId: undefined, fromKm: undefined })}
        />
        <Chip
          label="Departure time"
          value={filters.timeMin === undefined ? undefined : windowText(filters.timeMin, 30)}
          onClick={() => setTimeOpen(true)}
          onClear={() => onChange({ timeMin: undefined })}
        />
      </div>
      {hasPoint(filters, 'from') || hasPoint(filters, 'to') ? (
        <div className="mt-3 flex flex-col gap-2">
          {hasPoint(filters, 'from') ? (
            <RadiusRow
              label="Start within"
              value={filters.fromKm}
              onChange={(fromKm) => onChange({ fromKm })}
            />
          ) : null}
          {hasPoint(filters, 'to') ? (
            <RadiusRow
              label="End within"
              value={filters.toKm}
              onChange={(toKm) => onChange({ toKm })}
            />
          ) : null}
        </div>
      ) : null}
      <DepartureSheet
        open={timeOpen}
        onOpenChange={setTimeOpen}
        mode="filter"
        initialStartMin={filters.timeMin}
        onDone={(d) => onChange({ timeMin: d.startMin })}
      />
      <LocationSheet
        open={sheet !== null}
        onOpenChange={(open) => !open && setSheet(null)}
        onSelect={(value, place) => {
          if (sheet === 'to') onChange({ to: value, toId: place?.id });
          if (sheet === 'from') onChange({ from: value, fromId: place?.id });
        }}
      />
    </div>
  );
}
