import { Settings2, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { useTripRequests } from '@/features/manage/api';

type Props = {
  tripId: string;
  /** Extra shortcuts, e.g. Invite, placed first. */
  children?: ReactNode;
};

const circle = 'bg-surface border-line flex size-14 items-center justify-center rounded-full border';

/** Round shortcuts on the host view: Manage (with pending badge) and Travellers (spec 7.10). */
export function HostShortcuts({ tripId, children }: Props) {
  const { data } = useTripRequests(tripId, 'pending');
  const pending = data?.length ?? 0;
  return (
    <nav aria-label="Host tools" className="mx-[18px] mt-4 flex justify-around">
      {children}
      <Link to={`/trips/${tripId}/manage`} className="flex flex-col items-center gap-1.5">
        <span className={`${circle} relative`}>
          <Settings2 aria-hidden="true" className="size-6" />
          {pending > 0 ? (
            <span
              aria-label={`${pending} pending`}
              className="bg-brand text-brand-ink absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold"
            >
              {pending}
            </span>
          ) : null}
        </span>
        <span className="text-sm font-semibold">Manage</span>
      </Link>
      <Link
        to={`/trips/${tripId}/manage?tab=travelling`}
        className="flex flex-col items-center gap-1.5"
      >
        <span className={circle}>
          <Users aria-hidden="true" className="size-6" />
        </span>
        <span className="text-sm font-semibold">Travellers</span>
      </Link>
    </nav>
  );
}
