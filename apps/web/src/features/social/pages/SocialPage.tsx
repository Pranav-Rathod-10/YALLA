import type { Event } from '@yalla/api-client';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

import { useMe } from '@/features/profile/api';

import { useEvents } from '../api';
import { ConcertSheet } from '../components/ConcertSheet';
import { ConcertCard } from '../components/ConcertCard';

/** Social tab: Big concerts (spec 7.7). */
export function SocialPage() {
  const { data, isPending, isError, refetch } = useEvents();
  const { data: me } = useMe();
  const navigate = useNavigate();
  // A shared event link opens its own sheet: /social?event={id}
  const [params, setParams] = useSearchParams();
  const [tapped, setTapped] = useState<Event | null>(null);
  const linked = params.get('event');
  const chosen = tapped ?? data?.find((e) => e.id === linked) ?? null;
  return (
    <div className="flex flex-col gap-4 px-[18px] pt-5">
      <header>
        <h1 className="font-display text-[26px] leading-8 font-bold">Big concerts</h1>
        <p className="text-muted mt-1 text-sm">Tap a concert to find rides there or back home.</p>
      </header>
      {isPending ? (
        <div aria-busy="true" className="flex flex-col gap-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-48 rounded-[18px]" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load concerts"
          description="Check your connection and try again."
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        />
      ) : data.length === 0 ? (
        <EmptyState title="No concerts yet" description="Big events will show up here." />
      ) : (
        <ul className="flex flex-col gap-4">
          {data.map((event, index) => (
            <li key={event.id}>
              <ConcertCard event={event} index={index} onOpen={() => setTapped(event)} />
            </li>
          ))}
        </ul>
      )}
      <ConcertSheet
        event={chosen}
        home={me?.home_place ?? null}
        onOpenChange={(open) => {
          if (open) return;
          setTapped(null);
          if (linked) setParams({}, { replace: true });
        }}
        onChoose={(from, to) => {
          // The time filter is left out on purpose, so rides at any time show (spec 7.7).
          const params = new URLSearchParams({ from, to });
          void navigate(`/trips?${params.toString()}`);
        }}
      />
    </div>
  );
}
