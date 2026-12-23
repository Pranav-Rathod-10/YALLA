import type { TripRequest } from '@yalla/api-client';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import { formatWhen } from '@yalla/shared';

type Props = {
  request: TripRequest;
  direction: 'sent' | 'received';
  /** Called when the host taps Accept or Decline on a pending received request. */
  onDecide?: (status: 'accepted' | 'declined') => void;
  /** Make the top of the row open Manage for this trip (Received tab, spec 7.6). */
  linkToManage?: boolean;
};

/** One row of the Requests list (spec 7.6). */
export function RequestRow({ request, direction, onDecide, linkToManage }: Props) {
  const sent = direction === 'sent';
  const person = sent ? request.host : request.requester;
  const canDecide = !sent && request.status === 'pending' && onDecide;
  return (
    <Card className="flex flex-col gap-3 p-3.5">
      <Top to={linkToManage ? `/trips/${request.trip_id}/manage` : undefined}>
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
      </Top>
      {request.message ? (
        <p className="text-muted text-sm break-words">“{request.message}”</p>
      ) : null}
      {canDecide ? (
        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            aria-label={`Decline ${request.requester.name}`}
            onClick={() => onDecide('declined')}
          >
            Decline
          </Button>
          <Button
            className="flex-1"
            aria-label={`Accept ${request.requester.name}`}
            onClick={() => onDecide('accepted')}
          >
            Accept
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

/** Top of a row: a link to Manage when `to` is set, otherwise a plain block. */
function Top({ to, children }: { to?: string; children: ReactNode }) {
  const className = 'flex items-center gap-3';
  return to ? (
    <Link to={to} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}
