import { BackHeader } from '@/components/layout/BackHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

import { useAlerts } from '../api';
import { AlertRow } from '../components/AlertRow';

/** Alerts: requests and decisions on your trips (spec 7.8). */
export function AlertsPage() {
  const { data, isPending, isError, refetch } = useAlerts();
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
              <AlertRow alert={alert} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
