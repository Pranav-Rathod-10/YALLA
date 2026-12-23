import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';

import { BackHeader } from '@/components/layout/BackHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { toast } from '@/components/ui/Toaster';
import { MISSING_PRICE, PostBar } from '@/features/post-trip/components/PostBar';
import { TripFormFields } from '@/features/post-trip/components/TripFormFields';
import {
  formFromTrip,
  isComplete,
  toTripPatch,
  type PostTripForm,
} from '@/features/post-trip/form';
import { useTrip } from '@/features/trips/api';
import { queryKeys } from '@/lib/api/query-keys';
import type { TripDetailView } from '@/lib/api/types';

import { useDeleteTrip, useUpdateTrip } from '../api';
import { DeleteTripSheet } from '../components/DeleteTripSheet';

/** Edit Trip: the post form prefilled, host only (spec 7.13). */
export function EditTripPage() {
  const { tripId = '' } = useParams();
  const { data: trip, isPending, isError } = useTrip(tripId);

  if (isPending) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3 p-[18px]">
        <Skeleton className="h-16 rounded-[18px]" />
        <Skeleton className="h-16 rounded-[18px]" />
      </div>
    );
  }
  if (isError || !trip.is_host || trip.status === 'completed') {
    return (
      <div className="bg-surface-gray min-h-dvh">
        <BackHeader title="Edit Trip" />
        <EmptyState
          title="You cannot edit this trip"
          description="Only the host can edit a trip that has not finished."
        />
      </div>
    );
  }
  return <EditForm trip={trip} />;
}

function EditForm({ trip }: { trip: TripDetailView }) {
  const navigate = useNavigate();
  const [form, setForm] = useState<PostTripForm>(() => formFromTrip(trip));
  const [tried, setTried] = useState(false);
  const update = useUpdateTrip(trip.id);
  const remove = useDeleteTrip(trip.id);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const client = useQueryClient();
  const deleted = useRef(false);
  // Drop the cached trip only once this screen is gone, so it never refetches a 404 on screen.
  useEffect(
    () => () => {
      if (deleted.current) client.removeQueries({ queryKey: queryKeys.trip(trip.id) });
    },
    [client, trip.id],
  );

  return (
    <div className="bg-surface-gray min-h-dvh">
      <BackHeader
        title="Edit Trip"
        right={
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="text-danger border-danger-line bg-surface min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold"
          >
            Delete Trip
          </button>
        }
      />
      <TripFormFields form={form} setForm={setForm} editing />
      <PostBar
        label="Update Trip"
        showMissing={tried && !isComplete(form)}
        missing={form.rideType === 'own_car' ? MISSING_PRICE : undefined}
        busy={update.isPending}
        onPost={() => {
          setTried(true);
          const body = toTripPatch(form);
          if (!body) return;
          update.mutate(body, {
            onSuccess: () => {
              toast('Trip updated');
              void navigate(`/trips/${trip.id}`, { replace: true });
            },
          });
        }}
      />
      <DeleteTripSheet
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        busy={remove.isPending}
        onDelete={() =>
          remove.mutate(undefined, {
            onSuccess: () => {
              deleted.current = true;
              toast('Trip deleted');
              void navigate('/trips', { replace: true });
            },
          })
        }
      />
    </div>
  );
}
