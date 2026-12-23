import { useState } from 'react';
import { useParams } from 'react-router';

import { BackHeader } from '@/components/layout/BackHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSendQuery } from '@/features/queries/api';
import { QueriesCard } from '@/features/queries/QueriesCard';
import { QuerySheet } from '@/features/queries/QuerySheet';
import { useCancelRequest, useSendRequest } from '@/features/requests/api';
import { RideCard } from '@/features/routes/RideCard';
import { viewMode } from '@/lib/api/types';

import { useToggleSave, useTrip } from '../api';
import { DetailsCard, isFull } from '../components/DetailsCard';
import { HostShortcuts } from '../components/HostShortcuts';
import { ExpenseRow } from '../components/ExpenseRow';
import { InviteRow } from '../components/InviteRow';
import { PlayersCard } from '../components/PlayersCard';
import { RequestSheet } from '../components/RequestSheet';
import { RouteCard } from '../components/RouteCard';
import { TravellersCard } from '../components/TravellersCard';
import { TripBoardBar } from '../components/TripBoardBar';
import { TripMenu } from '../components/TripMenu';
import { TripHeader } from '../components/TripHeader';
import { VisitorBar } from '../components/VisitorBar';

export function TripDetailsPage() {
  const { tripId = '' } = useParams();
  const { data: trip, isPending, isError } = useTrip(tripId);
  const { mutate: toggleSave } = useToggleSave();
  const send = useSendRequest(tripId);
  const cancel = useCancelRequest(tripId);
  const sendQuery = useSendQuery(tripId);
  const [queryOpen, setQueryOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);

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
      <div className="bg-surface-gray min-h-dvh">
        <BackHeader title="Trip" />
        <EmptyState
          title="Trip not found"
          description="It may have been deleted or the link is wrong."
        />
      </div>
    );
  }

  const mode = viewMode(trip);

  if (mode === 'visitor') {
    return (
      <div className="bg-surface-gray min-h-dvh pb-40">
        <TripHeader trip={trip} onToggleSave={(saved) => toggleSave({ id: trip.id, saved })} />
        <RouteCard trip={trip} />
        <div className="mt-4 flex flex-col gap-4">
          <RideCard trip={trip} />
          <DetailsCard trip={trip} />
          <TravellersCard trip={trip} />
          <QueriesCard trip={trip} />
        </div>
        <VisitorBar
          trip={trip}
          busy={send.isPending || cancel.isPending}
          onSendQuery={() => setQueryOpen(true)}
          onRequest={() => setRequestOpen(true)}
          onCancelRequest={() => trip.my_request && cancel.mutate(trip.my_request.id)}
        />
        <QuerySheet
          open={queryOpen}
          onOpenChange={setQueryOpen}
          title="Send Query"
          intro={`Ask ${trip.host.name || 'the host'} anything before you request to join.`}
          placeholder="For example: is there space for a suitcase?"
          sendLabel="Send Query"
          busy={sendQuery.isPending}
          onSend={(text) => sendQuery.mutate(text, { onSuccess: () => setQueryOpen(false) })}
        />
        <RequestSheet
          open={requestOpen}
          onOpenChange={setRequestOpen}
          hostName={trip.host.name}
          destination={trip.to_place.name}
          busy={send.isPending}
          onSend={(message) => send.mutate(message, { onSuccess: () => setRequestOpen(false) })}
        />
      </div>
    );
  }

  const completed = trip.status === 'completed';
  if (mode === 'host') {
    return (
      <div className="bg-surface-gray min-h-dvh pb-40">
        <TripHeader trip={trip} right={<TripMenu trip={trip} />} />
        <RouteCard
          trip={trip}
          status={
            completed ? 'Trip completed' : isFull(trip) ? 'Trip full' : 'You are hosting this trip'
          }
        />
        <HostShortcuts tripId={trip.id} />
        <div className="mt-4 flex flex-col gap-4">
          <RideCard trip={trip} />
          <ExpenseRow />
          <DetailsCard trip={trip} title="Other instructions" />
          <PlayersCard trip={trip} />
          <InviteRow tripId={trip.id} />
          <QueriesCard trip={trip} />
        </div>
        <TripBoardBar tripId={trip.id} />
      </div>
    );
  }

  // Accepted traveller.
  return (
    <div className="bg-surface-gray min-h-dvh pb-40">
      <TripHeader trip={trip} right={<TripMenu trip={trip} />} />
      <RouteCard trip={trip} status={completed ? 'Trip completed' : 'Your request was accepted'} />
      <div className="mt-4 flex flex-col gap-4">
        <RideCard trip={trip} />
        <ExpenseRow />
        <DetailsCard trip={trip} title="Other instructions" />
        <TravellersCard trip={trip} />
        <QueriesCard trip={trip} />
      </div>
      <TripBoardBar tripId={trip.id} />
    </div>
  );
}
