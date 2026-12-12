import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

import { useTrips } from '../api';
import type { TripFilters } from '../filters';
import { TripCard } from './TripCard';

/** "Explore all trips" list with loading and error states (spec 7.3). */
export function TripList({ filters }: { filters: TripFilters }) {
  const { data, isPending, isError, refetch } = useTrips(filters);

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
  return (
    <ul className="flex flex-col gap-3">
      {data.map((trip) => (
        <li key={trip.id}>
          <TripCard trip={trip} />
        </li>
      ))}
    </ul>
  );
}
