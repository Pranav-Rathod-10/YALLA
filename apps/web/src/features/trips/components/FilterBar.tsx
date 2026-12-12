import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';

import { Chip } from '@/components/ui/Chip';
import { DepartureSheet } from '@/components/ui/DepartureSheet';
import { windowText } from '@/lib/departure';
import { LocationSheet } from '@/features/places/LocationSheet';

import type { TripFilters } from '../filters';

type Props = {
  filters: TripFilters;
  onChange: (key: keyof TripFilters, value: string | number | undefined) => void;
};

/** "Filter by" row with Destination, Start point and Departure time chips (spec 7.3). */
export function FilterBar({ filters, onChange }: Props) {
  const [sheet, setSheet] = useState<'to' | 'from' | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);

  return (
    <div>
      <p className="text-muted mb-2 flex items-center gap-1.5 text-xs font-semibold">
        <SlidersHorizontal aria-hidden="true" className="size-4" />
        Filter by
      </p>
      <div className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] pb-1">
        <Chip
          label="Destination"
          value={filters.to}
          onClick={() => setSheet('to')}
          onClear={() => onChange('to', undefined)}
        />
        <Chip
          label="Start point"
          value={filters.from}
          onClick={() => setSheet('from')}
          onClear={() => onChange('from', undefined)}
        />
        <Chip
          label="Departure time"
          value={filters.timeMin === undefined ? undefined : windowText(filters.timeMin, 30)}
          onClick={() => setTimeOpen(true)}
          onClear={() => onChange('timeMin', undefined)}
        />
      </div>
      <DepartureSheet
        open={timeOpen}
        onOpenChange={setTimeOpen}
        mode="filter"
        initialStartMin={filters.timeMin}
        onDone={(d) => onChange('timeMin', d.startMin)}
      />
      <LocationSheet
        open={sheet !== null}
        onOpenChange={(open) => !open && setSheet(null)}
        onSelect={(value) => sheet && onChange(sheet, value)}
      />
    </div>
  );
}
