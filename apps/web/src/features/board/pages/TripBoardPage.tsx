import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { Pill } from '@/components/ui/Pill';
import { Skeleton } from '@/components/ui/Skeleton';
import { useMe } from '@/features/profile/api';
import { useTrip } from '@/features/trips/api';

import { useBoardMessages, useSendMessage } from '../api';
import { Composer } from '../components/Composer';
import { FrozenBanner, FrozenInput } from '../components/FrozenNotice';
import { dayLabel, groupByDay } from '@yalla/shared';
import { MessageBubble } from '../components/MessageBubble';

/** Trip Board: the group chat of a trip, for its host and accepted travellers (spec 7.12). */
export function TripBoardPage() {
  const { tripId = '' } = useParams();
  const navigate = useNavigate();
  const { data: trip, isPending, isError } = useTrip(tripId);
  const { data: me } = useMe();
  const allowed = trip ? trip.is_host || trip.is_traveller : false;
  const board = useBoardMessages(tripId, allowed);
  const send = useSendMessage(tripId, me);
  const endRef = useRef<HTMLDivElement>(null);
  const count = board.data?.length ?? 0;
  // Keep the newest message in view (jsdom has no scrollIntoView).
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [count]);

  if (!isPending && (isError || !allowed)) {
    return (
      <div className="bg-surface-gray min-h-dvh">
        <EmptyState
          title="Trip Board is for people on the trip"
          description="The host and accepted travellers can chat here."
        />
      </div>
    );
  }

  const frozen = trip?.status === 'completed';
  const members = trip?.travellers.length ?? 0;
  const groups = trip && board.data ? groupByDay(board.data, trip.timezone) : [];

  return (
    <div className="bg-surface-gray flex min-h-dvh flex-col">
      <header className="bg-surface-gray border-line flex items-center gap-3 border-b px-[18px] pt-[max(env(safe-area-inset-top),12px)] pb-3">
        <button
          type="button"
          aria-label="Back"
          onClick={() => void navigate(-1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface shadow-card"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display truncate text-lg leading-6 font-bold">
            {trip?.title ?? 'Trip Board'}
          </h1>
          {trip ? (
            <p className="text-brand-deep text-sm font-medium">
              {members} {members === 1 ? 'Member' : 'Members'}
            </p>
          ) : null}
        </div>
      </header>
      {frozen ? <FrozenBanner /> : null}

      <div role="log" aria-label="Messages" className="flex flex-1 flex-col gap-3 px-[18px] py-4">
        {board.isPending || isPending ? (
          <div aria-busy="true" className="flex flex-col gap-3">
            <Skeleton className="h-12 w-2/3 rounded-[18px]" />
            <Skeleton className="ml-auto h-12 w-1/2 rounded-[18px]" />
          </div>
        ) : board.isError ? (
          <EmptyState title="Could not load messages" description="Check your connection." />
        ) : groups.length === 0 ? (
          <EmptyState title="No messages yet" description="Say hello to your fellow travellers." />
        ) : (
          groups.map((g) => (
            <section
              key={g.date}
              aria-label={dayLabel(g.date, trip!.timezone)}
              className="flex flex-col gap-3"
            >
              <div className="flex justify-center">
                <Pill tone="tag">{dayLabel(g.date, trip!.timezone)}</Pill>
              </div>
              {g.messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  mine={m.sender !== null && m.sender.id === me?.id}
                  timeZone={trip!.timezone}
                />
              ))}
            </section>
          ))
        )}
        <div ref={endRef} />
      </div>
      {frozen ? <FrozenInput /> : <Composer onSend={(text) => send.mutateAsync(text)} />}
    </div>
  );
}
