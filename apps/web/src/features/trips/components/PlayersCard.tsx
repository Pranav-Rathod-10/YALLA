import { ChevronRight, UserPlus } from 'lucide-react';
import { useState } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { toast } from '@/components/ui/Toaster';
import { useSetCohost } from '@/features/manage/api';
import { CohostSheet } from '@/features/manage/components/CohostSheet';
import { vehicleText } from '@yalla/shared';
import type { TripDetailView } from '@/lib/api/types';

/** Host-only "Players (n)" card with the Add Co-host row (spec 7.14). */
export function PlayersCard({ trip }: { trip: TripDetailView }) {
  const others = trip.travellers.filter((t) => t.id !== trip.host.id);
  const [open, setOpen] = useState(false);
  const setCohost = useSetCohost(trip.id);
  const cohostId = trip.cohost_id ?? null;
  const cohost = others.find((t) => t.id === cohostId);
  return (
    <Card className="mx-[18px] p-4">
      <h2 className="font-display mb-2 text-[17px] font-semibold">Players ({others.length + 1})</h2>
      <ul className="flex flex-col gap-3">
        <li className="flex items-center gap-3">
          <Avatar name={trip.host.name} />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold">You</p>
            <p className="text-muted truncate text-xs">{vehicleText(trip)}</p>
          </div>
          <Pill tone="host">Host</Pill>
        </li>
        {others.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <Avatar name={p.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold">{p.name}</p>
              <p className="text-muted text-xs">Traveller</p>
            </div>
            {p.id === cohostId ? <Pill tone="host">Co-host</Pill> : null}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-line mt-3 flex min-h-12 w-full items-center gap-3 border-t pt-3 text-left"
      >
        <UserPlus aria-hidden="true" className="text-brand size-6" />
        <span className="flex-1 text-base font-semibold">
          {cohost ? `Co-host: ${cohost.name}` : 'Add Co-host'}
        </span>
        <ChevronRight aria-hidden="true" className="text-subtle size-5" />
      </button>
      <CohostSheet
        open={open}
        onOpenChange={setOpen}
        travellers={others}
        cohostId={cohostId}
        busy={setCohost.isPending}
        onPick={(user) =>
          setCohost.mutate(user.id, {
            onSuccess: () => {
              toast(`${user.name} is now co-host`);
              setOpen(false);
            },
          })
        }
        onRemove={() =>
          setCohost.mutate(null, {
            onSuccess: () => {
              toast('Co-host removed');
              setOpen(false);
            },
          })
        }
      />
    </Card>
  );
}
