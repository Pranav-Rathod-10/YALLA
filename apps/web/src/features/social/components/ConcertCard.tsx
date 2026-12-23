import type { Event } from '@yalla/api-client';
import { concertGradient, formatDay, formatTime } from '@yalla/shared';
import { MapPin } from 'lucide-react';

import { Art } from '@/components/ui/Art';
import { Card } from '@/components/ui/Card';

type Props = {
  event: Event;
  /** Place in the list, which picks the banner colours. */
  index: number;
  onOpen: () => void;
};

/** Concert card: gradient banner with a note graphic and date chip, then name and venue (7.7). */
export function ConcertCard({ event, index, onOpen }: Props) {
  const day = formatDay(event.starts_at, event.venue.timezone);
  const [start, end] = concertGradient(index);
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${event.name}, ${event.venue.name}, ${day}`}
        className="block w-full text-left"
      >
        <div
          className="relative h-[132px] overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${start}, ${end})` }}
        >
          <Art
            name="concert"
            className="absolute right-2 bottom-1 h-[116px] w-[174px] [&>svg]:overflow-visible"
          />
          <span className="text-brand-ink absolute top-3 left-3 rounded-full bg-ink/55 px-3 py-1 text-xs font-semibold">
            {day} · {formatTime(event.starts_at, event.venue.timezone)} onwards
          </span>
        </div>
        <div className="p-4">
          <p className="font-display text-lg font-semibold">{event.name}</p>
          <p className="text-muted mt-1 flex items-center gap-1 text-sm">
            <MapPin aria-hidden="true" className="size-4" />
            {event.venue.address || event.venue.name}
          </p>
        </div>
      </button>
    </Card>
  );
}
