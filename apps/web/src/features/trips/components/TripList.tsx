import { SearchX } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

import { useToggleSave, useTrips } from '../api';
import type { TripFilters } from '../filters';
import { TripCard } from './TripCard';

/** "Explore all trips" list with loading and error states (spec 7.3). */
type Props = { filters: TripFilters; onClearFilters?: () => void };

export function TripList({ filters, onClearFilters }: Props) {
  const { data, isPending, isError, refetch, locationFailed, retryLocation } = useTrips(filters);
  const { mutate: toggleSave } = useToggleSave();

  if (locationFailed) {
    return (
      <EmptyState
        title="Could not find your location"
        description="Allow location access for this site, or pick a place instead."
        action={<Button onClick={() => void retryLocation()}>Try again</Button>}
      />
    );
  }
  if (isPending) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[168px] rounded-[18px]" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <EmptyState
        title="Could not load trips"
        description="Check your connection and try again."
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      />
    );
  }
  if (data.length === 0) {
    const filtered = Object.values(filters).some((v) => v !== undefined);
    return (
      <EmptyState
        title="No trips match these filters."
        description="Clear a filter to see more."
        icon={<SearchX aria-hidden="true" className="size-10" />}
        action={
          filtered && onClearFilters ? (
            <Button variant="secondary" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : undefined
        }
      />
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {data.map((trip) => (
        <li key={trip.id}>
          <TripCard trip={trip} onToggleSave={(saved) => toggleSave({ id: trip.id, saved })} />
        </li>
      ))}
    </ul>
  );
}
