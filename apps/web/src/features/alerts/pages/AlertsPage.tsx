import { BackHeader } from '@/components/layout/BackHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

import { useEffect, useState } from 'react';

import { useAlerts, useMarkAlertsRead } from '../api';
import { AlertRow } from '../components/AlertRow';

/** Alerts: requests and decisions on your trips (spec 7.8). */
export function AlertsPage() {
  const { data, isPending, isError, refetch } = useAlerts();
  const { mutate: markRead } = useMarkAlertsRead();
  // Rows that were unread when the page opened stay highlighted while it is open.
  const [fresh, setFresh] = useState<Set<string> | null>(null);
  if (data && fresh === null) {
    setFresh(new Set(data.filter((a) => a.read_at === null).map((a) => a.id)));
  }
  // Runs once, when the first list arrives.
  useEffect(() => {
    if (fresh && fresh.size > 0) markRead();
  }, [fresh, markRead]);
  return (
    <div className="bg-surface min-h-dvh">
      <BackHeader title="Alerts" centered />
      {isPending ? (
        <div aria-busy="true" className="flex flex-col gap-3 px-[18px]">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 rounded-[14px]" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          title="Could not load alerts"
          description="Check your connection and try again."
          action={<Button onClick={() => void refetch()}>Try again</Button>}
        />
      ) : data.length === 0 ? (
        <EmptyState title="No alerts yet" description="Requests and replies will show up here." />
      ) : (
        <ul className="divide-line divide-y">
          {data.map((alert) => (
            <li key={alert.id}>
              <AlertRow alert={alert} fresh={fresh?.has(alert.id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
