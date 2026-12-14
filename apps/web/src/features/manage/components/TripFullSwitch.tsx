import { Switch } from '@/components/ui/Switch';
import type { TripDetailView } from '@/lib/api/assumed/trips';

import { useUpdateTrip } from '../api';

/** "Trip full" switch in the Manage header: blocks accepting more people while on (spec 7.11). */
export function TripFullSwitch({ trip }: { trip: TripDetailView }) {
  const update = useUpdateTrip(trip.id);
  const checked = update.isPending ? Boolean(update.variables?.full) : trip.status === 'full';
  // Every seat taken already closes the trip, so there is nothing for the switch to change.
  const seatsGone = trip.seats_left <= 0;
  return (
    <div className="mt-3">
      <Switch
        label="Trip full"
        checked={checked || seatsGone}
        disabled={seatsGone}
        onCheckedChange={(full) => update.mutate({ full })}
      />
      {seatsGone ? <p className="mt-1 text-sm text-white/80">All seats are taken.</p> : null}
    </div>
  );
}
