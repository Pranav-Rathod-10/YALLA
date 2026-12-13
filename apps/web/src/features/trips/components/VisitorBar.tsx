import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toaster';
import type { TripDetailView } from '@/lib/api/assumed/trips';

import { isFull } from './DetailsCard';

type Props = {
  trip: TripDetailView;
  busy?: boolean;
  onRequest: () => void;
  onCancelRequest: () => void;
};

/** Fixed bottom bar for visitors: Send Query and the request button (spec 7.4). */
export function VisitorBar({ trip, busy, onRequest, onCancelRequest }: Props) {
  const status = trip.my_request?.status;
  return (
    <div className="bg-surface-gray fixed inset-x-0 bottom-0 z-10 mx-auto flex w-full max-w-[480px] gap-3 px-[18px] pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-8px_24px_rgb(0_0_0/0.06)]">
      <Button
        variant="secondary"
        className="flex-1"
        onClick={() => toast('Queries are not available yet')}
      >
        Send Query
      </Button>
      {status === 'pending' ? (
        <Button
          className="bg-brand-deep active:bg-brand-deep flex-1"
          disabled={busy}
          onClick={onCancelRequest}
        >
          Request sent
        </Button>
      ) : status === 'declined' ? (
        <Button className="flex-1" disabled>
          Request declined
        </Button>
      ) : isFull(trip) ? (
        <Button className="flex-1" disabled>
          Trip full
        </Button>
      ) : trip.can_request ? (
        <Button className="flex-1" disabled={busy} onClick={onRequest}>
          Request to Join
        </Button>
      ) : (
        <Button className="flex-1" disabled>
          {trip.females_only ? 'Females only' : 'Unavailable'}
        </Button>
      )}
    </div>
  );
}
