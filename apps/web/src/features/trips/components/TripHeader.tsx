import { ArrowLeft, Bookmark } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { cn } from '@/lib/cn';
import { formatWindow } from '@/lib/format';
import type { TripDetailView } from '@/lib/api/assumed/trips';

type Props = {
  trip: TripDetailView;
  /** Replaces the bookmark on the right, e.g. the three-dot menu for travellers and hosts. */
  right?: ReactNode;
  onToggleSave?: (saved: boolean) => void;
};

/** Dark header of Trip details: back, bookmark, title with tag chip, date and time (spec 7.4). */
export function TripHeader({ trip, right, onToggleSave }: Props) {
  const navigate = useNavigate();
  const iconBtn = 'flex size-11 items-center justify-center rounded-full';
  return (
    <header className="bg-header-dark text-brand-ink px-[18px] pt-[max(env(safe-area-inset-top),12px)] pb-16">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Back"
          onClick={() => void navigate(-1)}
          className={cn(iconBtn, 'bg-white/10')}
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
        </button>
        {right ?? (
          <button
            type="button"
            aria-label={trip.saved ? 'Unsave trip' : 'Save trip'}
            aria-pressed={trip.saved}
            onClick={() => onToggleSave?.(!trip.saved)}
            className={iconBtn}
          >
            <Bookmark aria-hidden="true" className={cn('size-6', trip.saved && 'fill-current')} />
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-display min-w-0 text-[26px] leading-8 font-bold">{trip.title}</h1>
        {trip.tag ? (
          <span className="bg-surface text-ink rounded-full px-3 py-1 text-xs font-semibold">
            {trip.tag}
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-sm text-white/80">
        {formatWindow(trip.departs_at, trip.window_ends_at, trip.timezone)}
      </p>
    </header>
  );
}
