import { ArrowRight, Heart, MapPin } from 'lucide-react';
import { Link } from 'react-router';

import { AvatarStack } from '@/components/ui/AvatarStack';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import type { TripListItem } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { formatCost, formatWindow, seatsBadge, vehicleText } from '@yalla/shared';

type Props = {
  trip: TripListItem;
  /** Called when the heart is tapped, with the new saved state. */
  onToggleSave?: (saved: boolean) => void;
};

/** Trip card for the Trips list (spec 7.3). Tapping it opens Trip details. */
export function TripCard({ trip, onToggleSave }: Props) {
  const going = trip.seats_taken + 1; // the host always travels
  const badge = seatsBadge(trip.seats_left);
  const full = trip.status === 'full' || trip.seats_left === 0;
  return (
    <div className="relative">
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
            {full ? (
              <Pill tone="warn">Trip full</Pill>
            ) : badge ? (
              <Pill tone="warn">{badge}</Pill>
            ) : null}
          </div>
          <h3 className="font-display text-[17px] font-semibold">{trip.title}</h3>
          <p className="text-muted flex items-center gap-1.5 text-sm">
            <MapPin aria-hidden="true" className="text-brand size-4 shrink-0" />
            <span>{trip.from_place.name}</span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            <span>{trip.to_place.name}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Pill>{vehicleText(trip)}</Pill>
            <Pill>{formatCost(trip.cost_per_person, trip.cost_shared)}</Pill>
            {trip.females_only ? <Pill tone="female">Females only</Pill> : null}
            {trip.is_host ? <Pill tone="host">You are hosting</Pill> : null}
          </div>
        </Card>
      </Link>
      <button
        type="button"
        aria-label={trip.saved ? 'Unsave trip' : 'Save trip'}
        aria-pressed={trip.saved}
        onClick={() => onToggleSave?.(!trip.saved)}
        className="absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-full"
      >
        <Heart
          aria-hidden="true"
          className={cn('size-6', trip.saved ? 'fill-heart-on text-heart-on' : 'text-muted')}
        />
      </button>
    </div>
  );
}
