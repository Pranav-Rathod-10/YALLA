import { MapPin } from 'lucide-react';
import type { ReactNode } from 'react';

import { Card } from '@/components/ui/Card';
import type { TripDetailView } from '@/lib/api/assumed/trips';

/** White card overlapping the header: route, pickup and an optional status line (spec 7.4). */
export function RouteCard({ trip, status }: { trip: TripDetailView; status?: ReactNode }) {
  return (
    <Card className="-mt-10 mx-[18px] flex flex-col gap-2 p-4">
      <div className="flex items-start gap-3">
        <MapPin aria-hidden="true" className="text-brand mt-0.5 size-6 shrink-0" />
        <div className="min-w-0">
          <p className="font-display text-[17px] font-semibold">
            {trip.from_place.name} to {trip.to_place.name}
          </p>
          <p className="text-muted text-sm">Pickup: {trip.pickup}</p>
        </div>
      </div>
      {status ? <p className="text-brand-deep text-sm font-semibold">{status}</p> : null}
    </Card>
  );
}
