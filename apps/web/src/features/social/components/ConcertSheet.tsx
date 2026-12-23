import type { Event, Place } from '@yalla/api-client';

import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { shareLink } from '@/lib/share';
import { formatDay } from '@yalla/shared';

type Props = {
  event: Event | null;
  /** The user's Home base (profile), or null when not set. */
  home: Place | null;
  onOpenChange: (open: boolean) => void;
  /** Called with the Start point and Destination place names. */
  onChoose: (from: string, to: string) => void;
};

/** Concert ride sheet: ride to the concert or back home (spec 8.5). */
export function ConcertSheet({ event, home, onOpenChange, onChoose }: Props) {
  return (
    <Sheet
      open={event !== null}
      onOpenChange={onOpenChange}
      title={event?.name ?? 'Concert'}
      size="half"
    >
      {event ? (
        <div className="flex flex-col gap-3 pt-2">
          <p className="text-muted text-sm">
            {formatDay(event.starts_at, event.venue.timezone)} · {event.venue.address}. Find a ride:
          </p>
          {home ? (
            <>
              <Option
                title="Home → Concert"
                subline={`${home.name} to ${event.venue.name}`}
                onClick={() => onChoose(home.name, event.venue.name)}
              />
              <Option
                title="Concert → Home"
                subline={`${event.venue.name} to ${home.name}`}
                onClick={() => onChoose(event.venue.name, home.name)}
              />
            </>
          ) : (
            <p className="text-muted text-sm">
              Set a Home base on your profile to search rides to and from this concert.
            </p>
          )}
          <Button
            block
            variant="secondary"
            onClick={() => void shareLink(`/e/${event.id}`, `Share a ride to ${event.name}`)}
          >
            Share this event
          </Button>
        </div>
      ) : null}
    </Sheet>
  );
}

function Option({
  title,
  subline,
  onClick,
}: {
  title: string;
  subline: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="border-line min-h-[72px] rounded-[18px] border px-4 py-3 text-left"
    >
      <span className="block text-base font-bold">{title}</span>
      <span className="text-muted block text-sm">{subline}</span>
    </button>
  );
}
