import { ChevronRight, UserPlus } from 'lucide-react';

import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { toast } from '@/components/ui/Toaster';
import type { TripDetailView } from '@/lib/api/assumed/trips';

/** Host-only "Players (n)" card with the Add Co-host row (spec 7.14). */
export function PlayersCard({ trip }: { trip: TripDetailView }) {
  const others = trip.travellers.filter((t) => t.id !== trip.host.id);
  return (
    <Card className="mx-[18px] p-4">
      <h2 className="font-display mb-2 text-[17px] font-semibold">Players ({others.length + 1})</h2>
      <ul className="flex flex-col gap-3">
        <li className="flex items-center gap-3">
          <Avatar name={trip.host.name} />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold">You</p>
            <p className="text-muted truncate text-xs">{trip.vehicle}</p>
          </div>
          <Pill tone="host">Host</Pill>
        </li>
        {others.map((p) => (
          <li key={p.id} className="flex items-center gap-3">
            <Avatar name={p.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold">{p.name}</p>
              {/* ASSUMED: co-hosts are not in the API yet (GAP-07), so everyone else is a traveller. */}
              <p className="text-muted text-xs">Traveller</p>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => toast('Co-hosts are not available yet')}
        className="border-line mt-3 flex min-h-12 w-full items-center gap-3 border-t pt-3 text-left"
      >
        <UserPlus aria-hidden="true" className="text-brand size-6" />
        <span className="flex-1 text-base font-semibold">Add Co-host</span>
        <ChevronRight aria-hidden="true" className="text-subtle size-5" />
      </button>
    </Card>
  );
}
