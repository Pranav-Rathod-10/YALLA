import type { Place } from '@yalla/api-client';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';

import { Card } from '@/components/ui/Card';
import { LocationSheet } from '@/features/places/LocationSheet';
import { useRoutePreview } from '@/features/routes/api';
import { LazyRouteMap } from '@/features/routes/LazyRouteMap';
import { durationText } from '@/lib/ride';

import { MAX_CHECKPOINTS } from '../form';

type Props = {
  from: Place | null;
  to: Place | null;
  value: Place[];
  /** Seats offered; part of the preview because the fair price depends on it. */
  seats?: number;
  onChange: (checkpoints: Place[]) => void;
};

/** The fastest route, and places the host wants to drive through, in order. */
export function CheckpointsField({ from, to, value, seats, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const { data: route, isError } = useRoutePreview(
    from?.id,
    to?.id,
    value.map((c) => c.id),
    seats,
  );
  return (
    <Card variant="outlined" className="flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-base font-semibold">Route</h2>
        <p className="text-muted text-sm">
          Add checkpoints if you drive a certain way. People near them can find your trip too.
        </p>
      </div>
      {value.length > 0 ? (
        <ol aria-label="Checkpoints" className="flex flex-col gap-2">
          {value.map((c, i) => (
            <li key={c.id} className="bg-surface-gray flex items-center rounded-[12px] pl-3">
              <span className="min-w-0 flex-1 truncate">
                {i + 1}. {c.name}
              </span>
              <button
                type="button"
                aria-label={`Remove ${c.name}`}
                onClick={() => onChange(value.filter((x) => x.id !== c.id))}
                className="flex size-11 items-center justify-center"
              >
                <X aria-hidden="true" className="text-muted size-5" />
              </button>
            </li>
          ))}
        </ol>
      ) : null}
      {value.length < MAX_CHECKPOINTS ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-brand-deep inline-flex min-h-11 items-center gap-2 self-start font-semibold"
        >
          <Plus aria-hidden="true" className="size-5" />
          Add checkpoint
        </button>
      ) : null}
      {route && from && to ? (
        <>
          <p className="text-sm font-semibold">
            About {durationText(route.ride_minutes)} · {route.distance_km} km
          </p>
          <LazyRouteMap polyline={route.polyline} stops={[from, ...value, to]} />
        </>
      ) : null}
      {isError ? (
        <p className="text-muted text-sm">
          We could not work out the route. You can still post the trip.
        </p>
      ) : null}
      <LocationSheet
        open={open}
        onOpenChange={setOpen}
        allowCurrent={false}
        onSelect={(_text, place) => {
          const known = [from?.id, to?.id, ...value.map((c) => c.id)];
          if (place && !known.includes(place.id)) onChange([...value, place]);
        }}
      />
    </Card>
  );
}
