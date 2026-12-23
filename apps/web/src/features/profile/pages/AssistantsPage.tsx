import { BackHeader } from '@/components/layout/BackHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatWhen } from '@/lib/format';

import { useAssistants, useBlockAssistant } from '../api';

const MAY: Record<string, string> = {
  'yalla:read': 'find rides',
  'yalla:book': 'book and cancel',
  'yalla:chat': 'read and send messages',
  'yalla:host': 'post and manage your trips',
  'yalla:profile': 'see and change your profile',
};

const DID: Record<string, string> = {
  book_ride: 'Booked or asked for a ride',
  cancel_booking: 'Cancelled a booking',
  ask_host: 'Asked a host a question',
  reply_to_question: 'Answered a question',
  send_message: 'Sent a chat message',
  post_trip: 'Posted a trip',
  edit_trip: 'Changed a trip',
  delete_trip: 'Deleted a trip',
  start_ride: 'Started a ride',
  decide_request: 'Answered a join request',
  update_profile: 'Changed your profile',
  save_place: 'Saved a place',
};

/** AI assistants the person connected: what each may do, what it did, and Disconnect. */
export function AssistantsPage() {
  const { data, isPending, isError, refetch } = useAssistants();
  const block = useBlockAssistant();
  return (
    <div className="bg-surface-gray min-h-dvh pb-10">
      <BackHeader title="AI assistants" centered />
      <div className="flex flex-col gap-4 px-[18px] pt-2">
        {isPending ? (
          <Skeleton className="h-40 rounded-[18px]" />
        ) : isError ? (
          <EmptyState
            title="Could not load your assistants"
            description="Check your connection and try again."
            action={<Button onClick={() => void refetch()}>Try again</Button>}
          />
        ) : data.agents.length === 0 ? (
          <EmptyState
            title="No assistants connected"
            description="When you connect an AI assistant to Yalla, you can see what it does and disconnect it here."
          />
        ) : (
          <>
            {data.agents.map((agent) => (
              <Card key={agent.client_id} className="flex flex-col gap-2 p-4">
                <h2 className="font-display text-[17px] font-semibold break-words">{agent.name}</h2>
                <p className="text-muted text-sm">
                  {agent.disconnected
                    ? 'Disconnected. It cannot do anything in Yalla.'
                    : `Can ${agent.scopes.map((s) => MAY[s] ?? s).join(', ')}.`}
                </p>
                <p className="text-subtle text-[13px]">
                  Last used {formatWhen(agent.last_used_at)}
                </p>
                <Button
                  variant={agent.disconnected ? 'secondary' : 'danger'}
                  disabled={block.isPending}
                  onClick={() =>
                    block.mutate({ clientId: agent.client_id, blocked: !agent.disconnected })
                  }
                >
                  {agent.disconnected ? 'Allow again' : 'Disconnect'}
                </Button>
              </Card>
            ))}
            {data.actions.length > 0 ? (
              <section aria-labelledby="activity">
                <h2 id="activity" className="font-display mb-2 text-[17px] font-semibold">
                  What they did
                </h2>
                <Card>
                  <ul className="divide-line divide-y">
                    {data.actions.map((a) => (
                      <li key={a.id} className="flex min-h-12 items-center gap-3 px-4 py-2">
                        <span className="flex-1 text-[15px]">{DID[a.tool] ?? a.tool}</span>
                        <span className="text-muted text-sm">{formatWhen(a.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
