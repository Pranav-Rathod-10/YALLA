import { Clock } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useMe } from '@/features/profile/api';
import { useNow } from '@/hooks/useNow';
import type { TripDetailView } from '@/lib/api/types';
import { arrivalText, canStart, durationText } from '@yalla/shared';

import { useStartRide } from './api';
import { LazyRouteMap } from './LazyRouteMap';

/** How long the ride takes, when it arrives, the checkpoints and the route. */
export function RideCard({ trip }: { trip: TripDetailView }) {
  const now = useNow();
  const { data: me } = useMe();
  const start = useStartRide(trip.id);
  const manages = trip.is_host || (trip.cohost_id !== null && trip.cohost_id === me?.id);
  const startable = manages && canStart(trip, now);
  const arrival = arrivalText(trip, now);
  if (trip.ride_minutes == null && trip.checkpoints.length === 0 && !startable) return null;

  return (
    <Card className="mx-[18px] flex flex-col gap-3 p-4">
      {trip.ride_minutes != null ? (
        <div className="flex items-start gap-3">
          <Clock aria-hidden="true" className="text-brand mt-0.5 size-6 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-semibold">
              About {durationText(trip.ride_minutes)}
              {trip.distance_km != null ? ` · ${trip.distance_km} km` : ''}
            </h2>
            {arrival ? <p className="text-muted text-sm">{arrival}</p> : null}
          </div>
        </div>
      ) : null}
      {trip.checkpoints.length > 0 ? (
        <p className="text-sm">
          <span className="text-muted">Via </span>
          {trip.checkpoints.map((c) => c.name).join(', ')}
        </p>
      ) : null}
      {trip.route_polyline ? (
        <LazyRouteMap
          polyline={trip.route_polyline}
          stops={[trip.from_place, ...trip.checkpoints, trip.to_place]}
        />
      ) : null}
      {startable ? (
        <Button block disabled={start.isPending} onClick={() => start.mutate()}>
          Start ride
        </Button>
      ) : null}
    </Card>
  );
}
