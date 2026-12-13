import { useParams } from 'react-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

import { useToggleSave, useTrip } from '../api';
import { DetailsCard } from '../components/DetailsCard';
import { RouteCard } from '../components/RouteCard';
import { TravellersCard } from '../components/TravellersCard';
import { VisitorBar } from '../components/VisitorBar';
import { TripHeader } from '../components/TripHeader';

export function TripDetailsPage() {
  const { tripId = '' } = useParams();
  const { data: trip, isPending, isError } = useTrip(tripId);
  const { mutate: toggleSave } = useToggleSave();

  if (isPending) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        <Skeleton className="h-52 rounded-none" />
        <Skeleton className="mx-[18px] -mt-14 h-24 rounded-[18px]" />
      </div>
    );
  }
  if (isError) {
    return (
      <EmptyState
        title="Trip not found"
        description="It may have been deleted or the link is wrong."
      />
    );
  }
  return (
    <div className="bg-surface-gray min-h-dvh pb-40">
      <TripHeader trip={trip} onToggleSave={(saved) => toggleSave({ id: trip.id, saved })} />
      <RouteCard trip={trip} />
      <div className="mt-4 flex flex-col gap-4">
        <DetailsCard trip={trip} />
        <TravellersCard trip={trip} />
      </div>
      <VisitorBar />
    </div>
  );
}
