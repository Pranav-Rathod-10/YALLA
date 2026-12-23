import type { Schemas } from '@yalla/api-client';
import { requestStatusLabel } from '@yalla/shared';

import { cn } from '@/lib/cn';

type RequestStatus = Schemas['RequestStatus'];

const styles: Record<RequestStatus, string> = {
  pending: 'bg-status-pending-bg text-status-pending-ink',
  accepted: 'bg-status-accepted-bg text-status-accepted-ink',
  declined: 'bg-status-declined-bg text-status-declined-ink',
  cancelled: 'bg-surface-gray text-muted',
};

/** Request status pill (spec 7.6): Pending, Accepted, Declined. */
export function StatusPill({ status }: { status: RequestStatus }) {
  return (
    <span
      className={cn('inline-flex rounded-full px-3 py-1 text-xs font-semibold', styles[status])}
    >
      {requestStatusLabel[status]}
    </span>
  );
}
