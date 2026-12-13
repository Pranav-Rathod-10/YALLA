import type { TripRequest } from '@yalla/api-client';

import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import { formatWhen } from '@/lib/format';

type Props = { request: TripRequest; direction: 'sent' | 'received' };

/** One row of the Requests list (spec 7.6). */
export function RequestRow({ request, direction }: Props) {
  const sent = direction === 'sent';
  const person = sent ? request.host : request.requester;
  return (
    <Card className="flex items-center gap-3 p-3.5">
      <Avatar name={person.name} />
      <div className="min-w-0 flex-1">
        {sent ? (
          <p className="truncate text-base font-bold">{request.trip_title}</p>
        ) : (
          <p className="text-base">
            <strong>{request.requester.name}</strong> wants to join{' '}
            <strong>{request.trip_title}</strong>
          </p>
        )}
        <p className="text-muted text-xs">{formatWhen(request.created_at)}</p>
      </div>
      <StatusPill status={request.status} />
    </Card>
  );
}
