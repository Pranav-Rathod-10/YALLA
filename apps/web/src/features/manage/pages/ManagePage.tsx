import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { useNavigate, useParams, useSearchParams } from 'react-router';

import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDecideRequest } from '@/features/requests/api';
import { RequestRow } from '@/features/requests/components/RequestRow';
import { useTrip } from '@/features/trips/api';
import { formatDay } from '@yalla/shared';

import { useTripRequests, useTripTravellers } from '../api';
import { TripFullSwitch } from '../components/TripFullSwitch';

const TABS = ['requests', 'travelling', 'dropped'] as const;
type Tab = (typeof TABS)[number];

const trigger =
  'text-muted data-[state=active]:border-brand data-[state=active]:text-ink flex-1 border-b-2 border-transparent py-3 text-sm font-semibold';

/** Host-only screen to review requests and see who is travelling (spec 7.9). */
export function ManagePage() {
  const { tripId = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((t) => t === params.get('tab')) ?? 'requests';

  const { data: trip, isPending, isError } = useTrip(tripId);
  const isHost = trip?.is_host === true;
  const pending = useTripRequests(tripId, 'pending', isHost);
  const people = useTripTravellers(tripId, isHost);
  // Rows the host just decided stay hidden until the lists refetch.
  const [decided, setDecided] = useState<string[]>([]);
  const waiting = pending.data?.filter((r) => !decided.includes(r.id));
  const { mutate: decide } = useDecideRequest();

  const travelling = people.data?.filter((p) => p.status === 'travelling') ?? [];
  const dropped = people.data?.filter((p) => p.status === 'dropped_out') ?? [];

  if (!isPending && (isError || !trip.is_host)) {
    return (
      <div className="bg-surface-gray min-h-dvh">
        <EmptyState
          title="Only the host can manage this trip"
          description="Open the trip to see its details."
        />
      </div>
    );
  }

  return (
    <div className="bg-surface-gray min-h-dvh pb-24">
      <header className="bg-header-dark text-brand-ink px-[18px] pt-[max(env(safe-area-inset-top),12px)] pb-5">
        <button
          type="button"
          aria-label="Back"
          onClick={() => void navigate(-1)}
          className="flex size-11 items-center justify-center rounded-full bg-white/10"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </button>
        <h1 className="font-display mt-3 text-[26px] leading-8 font-bold">Manage</h1>
        {trip ? (
          <p className="mt-1 text-sm text-white/80">
            {trip.title} / {formatDay(trip.departs_at, trip.timezone)}
          </p>
        ) : null}
        {trip && trip.status !== 'completed' ? <TripFullSwitch trip={trip} /> : null}
      </header>

      <Tabs.Root value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <Tabs.List
          aria-label="Manage trip"
          className="bg-surface border-line flex border-b px-[18px]"
        >
          <Tabs.Trigger value="requests" className={trigger}>
            Requests ({waiting?.length ?? 0})
          </Tabs.Trigger>
          <Tabs.Trigger value="travelling" className={trigger}>
            Travelling ({travelling.length})
          </Tabs.Trigger>
          <Tabs.Trigger value="dropped" className={trigger}>
            Dropped out ({dropped.length})
          </Tabs.Trigger>
        </Tabs.List>

        <div className="px-[18px] pt-4">
          <Tabs.Content value="requests" className="flex flex-col gap-3">
            {pending.isPending ? (
              <Skeleton className="h-[76px] rounded-[18px]" />
            ) : waiting?.length ? (
              waiting.map((r) => (
                <RequestRow
                  key={r.id}
                  request={r}
                  direction="received"
                  onDecide={(status) => {
                    setDecided((ids) => [...ids, r.id]);
                    decide(
                      { id: r.id, status },
                      { onError: () => setDecided((ids) => ids.filter((x) => x !== r.id)) },
                    );
                  }}
                />
              ))
            ) : (
              <EmptyState title="No new requests" description="New requests will show up here." />
            )}
          </Tabs.Content>

          <Tabs.Content value="travelling" className="flex flex-col gap-3">
            {people.isPending ? (
              <Skeleton className="h-16 rounded-[18px]" />
            ) : travelling.length ? (
              travelling.map(({ user }) => <PersonRow key={user.id} name={user.name} />)
            ) : (
              <EmptyState
                title="Nobody travelling yet"
                description="Accepted people appear here."
              />
            )}
          </Tabs.Content>

          <Tabs.Content value="dropped" className="flex flex-col gap-3">
            {people.isPending ? (
              <Skeleton className="h-16 rounded-[18px]" />
            ) : dropped.length ? (
              dropped.map(({ user }) => <PersonRow key={user.id} name={user.name} />)
            ) : (
              <EmptyState title="No one dropped out" />
            )}
          </Tabs.Content>
        </div>
      </Tabs.Root>
    </div>
  );
}

function PersonRow({ name }: { name: string }) {
  return (
    <Card className="flex items-center gap-3 p-3.5">
      <Avatar name={name} />
      <p className="text-base font-bold">{name}</p>
    </Card>
  );
}
