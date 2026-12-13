import { useUpdateTrip } from '@/features/manage/api';
import { Card } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import type { TripDetailView } from '@/lib/api/assumed/trips';

/** Host-only switch that closes the trip to new requests (spec 7.10). */
export function TripFullCard({ trip }: { trip: TripDetailView }) {
  const update = useUpdateTrip(trip.id);
  const checked = update.isPending ? Boolean(update.variables?.full) : trip.status === 'full';
  return (
    <Card className="mx-[18px] p-4">
      <Switch
        label="Trip full"
        description="Stops new requests and accepting more people."
        checked={checked}
        onCheckedChange={(full) => update.mutate({ full })}
      />
    </Card>
  );
}
