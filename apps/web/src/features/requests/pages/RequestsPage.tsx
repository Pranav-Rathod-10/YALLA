import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';

import { useDecideRequest, useRequests } from '../api';
import { RequestRow } from '../components/RequestRow';

type Direction = 'sent' | 'received';

export function RequestsPage() {
  const [direction, setDirection] = useState<Direction>('sent');
  const { data, isPending, isError, refetch } = useRequests(direction);
  const { mutate: decide } = useDecideRequest();

  return (
    <div className="flex flex-col gap-4 px-[18px] pt-5">
      <h1 className="sr-only">Requests</h1>
      <SegmentedControl<Direction>
        label="Requests"
        value={direction}
        onChange={setDirection}
        options={[
          { value: 'sent', label: 'Sent' },
          { value: 'received', label: 'Received' },
        ]}
      />
      {isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[76px] rounded-[18px]" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load requests"
          description="Check your connection and try again."
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        />
      ) : data.length === 0 ? (
        <EmptyState
          title={direction === 'sent' ? 'No requests sent' : 'No requests yet'}
          description={
            direction === 'sent'
              ? 'Find a trip and tap Request to Join.'
              : 'Requests on your trips will show up here.'
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((request) => (
            <li key={request.id}>
              <RequestRow
                request={request}
                direction={direction}
                linkToManage={direction === 'received'}
                onDecide={(status) => decide({ id: request.id, status })}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
