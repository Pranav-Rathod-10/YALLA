import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useMe } from '@/features/profile/api';
import type { TripDetailView, TripQuery } from '@/lib/api/types';

import { useReplyToQuery, useTripQueries } from './api';
import { QuerySheet } from './QuerySheet';

const SentWithAi = () => <span className="text-muted block text-[11px]">Sent with AI</span>;

/**
 * Queries on a trip (spec 7.14, proposal 0003). The host and co-host see all of them and can
 * reply; anyone else sees their own with the answer, and nothing if they never asked.
 */
export function QueriesCard({ trip }: { trip: TripDetailView }) {
  const { data: me } = useMe();
  const { data: queries, isError, refetch } = useTripQueries(trip.id);
  const reply = useReplyToQuery(trip.id);
  const [replyingTo, setReplyingTo] = useState<TripQuery | null>(null);
  const manages = trip.is_host || (trip.cohost_id !== null && trip.cohost_id === me?.id);

  if (!manages && !queries?.length) return null;
  return (
    <Card className="mx-[18px] p-4">
      <h2 className="font-display text-[17px] font-semibold">
        {manages ? `Queries (${queries?.length ?? 0})` : 'Your queries'}
      </h2>
      {isError ? (
        <div className="mt-1 flex items-center justify-between gap-3">
          <p className="text-muted text-sm">Could not load queries.</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : queries?.length === 0 ? (
        <p className="text-muted mt-1 text-sm">
          There are no queries yet! Queries sent by travellers will be shown here.
        </p>
      ) : (
        <ul className="divide-line mt-2 divide-y">
          {queries?.map((q) => (
            <li key={q.id} className="py-3 last:pb-0">
              {manages ? (
                <p className="text-sm font-semibold">{q.asker.name || 'Someone'}</p>
              ) : null}
              <p className="text-[15px] break-words">{q.text}</p>
              {q.via_ai ? <SentWithAi /> : null}
              {q.reply ? (
                <p className="bg-surface-gray mt-2 rounded-[14px] px-3 py-2 text-sm break-words">
                  <span className="font-semibold">Reply: </span>
                  {q.reply}
                  {q.reply_via_ai ? <SentWithAi /> : null}
                </p>
              ) : manages ? (
                <Button variant="secondary" className="mt-2" onClick={() => setReplyingTo(q)}>
                  Reply
                </Button>
              ) : (
                <p className="text-subtle mt-1 text-[13px]">Waiting for a reply</p>
              )}
            </li>
          ))}
        </ul>
      )}
      <QuerySheet
        open={replyingTo !== null}
        onOpenChange={(open) => !open && setReplyingTo(null)}
        title="Reply"
        intro={replyingTo?.text ?? ''}
        placeholder="Write your reply."
        sendLabel="Send Reply"
        busy={reply.isPending}
        onSend={(text) =>
          replyingTo &&
          reply.mutate({ queryId: replyingTo.id, text }, { onSuccess: () => setReplyingTo(null) })
        }
      />
    </Card>
  );
}
