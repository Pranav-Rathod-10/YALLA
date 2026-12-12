import type { Schemas } from '@yalla/api-client';

import { cn } from '@/lib/cn';

type RequestStatus = Schemas['RequestStatus'];

const styles: Record<RequestStatus, { cls: string; label: string }> = {
  pending: { cls: 'bg-status-pending-bg text-status-pending-ink', label: 'Pending' },
  accepted: { cls: 'bg-status-accepted-bg text-status-accepted-ink', label: 'Accepted' },
  declined: { cls: 'bg-status-declined-bg text-status-declined-ink', label: 'Declined' },
  cancelled: { cls: 'bg-surface-gray text-muted', label: 'Cancelled' },
};

/** Request status pill (spec 7.6): Pending, Accepted, Declined. */
export function StatusPill({ status }: { status: RequestStatus }) {
  const { cls, label } = styles[status];
  return (
    <span className={cn('inline-flex rounded-full px-3 py-1 text-xs font-semibold', cls)}>
      {label}
    </span>
  );
}
