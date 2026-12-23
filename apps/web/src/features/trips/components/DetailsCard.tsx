import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import type { TripDetailView } from '@/lib/api/types';
import { formatCost, formatDay, vehicleText } from '@yalla/shared';

import { FullStamp } from './FullStamp';

/** A trip is full when the API says so or when no seats are left. */
export const isFull = (trip: Pick<TripDetailView, 'status' | 'seats_left'>) =>
  trip.status === 'full' || trip.seats_left === 0;

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <dt className="text-muted text-sm">{label}</dt>
      <dd className="text-right text-base font-semibold">{children}</dd>
    </div>
  );
}

/** "Trip details" card: dates, vehicle, cost, seats left and grey tags (spec 7.4). */
export function DetailsCard({
  trip,
  title = 'Trip details',
  seatsSlot,
}: {
  trip: TripDetailView;
  title?: string;
  seatsSlot?: React.ReactNode;
}) {
  return (
    <Card className="mx-[18px] p-4">
      <h2 className="font-display mb-1 text-[17px] font-semibold">{title}</h2>
      <dl className="divide-line divide-y">
        <Row label="Dates">{formatDay(trip.departs_at, trip.timezone)}</Row>
        <Row label="Vehicle">{vehicleText(trip)}</Row>
        <Row label={trip.ride_type === 'own_car' ? 'Price per seat' : 'Cost per person'}>
          {formatCost(trip.cost_per_person, trip.cost_shared)}
        </Row>
        <Row label="Seats left">
          {seatsSlot ?? (isFull(trip) ? <FullStamp /> : String(trip.seats_left).padStart(2, '0'))}
        </Row>
      </dl>
      {trip.ride_type === 'own_car' && trip.cost_per_person ? (
        <p className="text-muted mt-2 text-sm">
          {trip.is_host ? 'Riders pay you directly.' : 'You pay the host directly.'}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Pill>{trip.joining === 'approval' ? 'Host approval' : 'Instant join'}</Pill>
        {trip.cost_shared ? <Pill>Cost shared</Pill> : null}
        {trip.females_only ? <Pill tone="female">Females only</Pill> : null}
      </div>
    </Card>
  );
}
