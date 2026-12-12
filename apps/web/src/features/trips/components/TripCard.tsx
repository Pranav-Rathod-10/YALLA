import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router';

import { AvatarStack } from '@/components/ui/AvatarStack';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import type { TripListItem } from '@/lib/api/assumed/trips';
import { formatCost, formatWindow, seatsBadge } from '@/lib/format';

/** Trip card for the Trips list (spec 7.3). Tapping it opens Trip details. */
export function TripCard({ trip }: { trip: TripListItem }) {
  const going = trip.seats_taken + 1; // the host always travels
  const badge = seatsBadge(trip.seats_left);
  return (
    <Link to={`/trips/${trip.id}`} className="block rounded-[18px]">
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex" data-testid="date-pill">
          <Pill tone="time">
            {formatWindow(trip.departs_at, trip.window_ends_at, trip.timezone)}
          </Pill>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <AvatarStack names={trip.travellers.map((t) => t.name)} />
          <span className="text-muted">
            • {going}/{trip.passenger_seats + 1} going
          </span>
          {badge ? <Pill tone="warn">{badge}</Pill> : null}
        </div>
        <h3 className="font-display text-[17px] font-semibold">{trip.title}</h3>
        <p className="text-muted flex items-center gap-1.5 text-sm">
          <MapPin aria-hidden="true" className="text-brand size-4 shrink-0" />
          <span>{trip.from_place.name}</span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          <span>{trip.to_place.name}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Pill>{trip.vehicle}</Pill>
          <Pill>{formatCost(trip.cost_per_person, trip.cost_shared)}</Pill>
          {trip.females_only ? <Pill tone="female">Females only</Pill> : null}
        </div>
      </Card>
    </Link>
  );
}
