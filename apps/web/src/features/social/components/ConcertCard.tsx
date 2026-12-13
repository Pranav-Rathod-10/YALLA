import type { Event } from '@yalla/api-client';
import { MapPin, Music2 } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { formatDay } from '@/lib/format';

type Props = { event: Event; onOpen: () => void };

/** Concert card: gradient banner with a note graphic and date chip, then name and venue (7.7). */
export function ConcertCard({ event, onOpen }: Props) {
  const day = formatDay(event.starts_at, event.venue.timezone);
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${event.name}, ${event.venue.name}, ${day}`}
        className="block w-full text-left"
      >
        <div className="from-brand to-header-dark relative flex h-28 items-center justify-center bg-gradient-to-br">
          <Music2 aria-hidden="true" className="text-brand-ink/80 size-12" />
          <span className="bg-surface text-ink absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold">
            {day}
          </span>
        </div>
        <div className="p-4">
          <p className="font-display text-lg font-semibold">{event.name}</p>
          <p className="text-muted mt-1 flex items-center gap-1 text-sm">
            <MapPin aria-hidden="true" className="size-4" />
            {event.venue.name}
          </p>
        </div>
      </button>
    </Card>
  );
}
