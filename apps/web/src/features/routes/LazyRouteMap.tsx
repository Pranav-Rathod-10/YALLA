import { lazy, Suspense } from 'react';

import { Skeleton } from '@/components/ui/Skeleton';

import type { RouteMapProps } from './RouteMap';

const RouteMap = lazy(() => import('./RouteMap'));

/** Loads the map library only on screens that show a route. */
export function LazyRouteMap(props: RouteMapProps) {
  return (
    <div className="overflow-hidden rounded-[14px]">
      <Suspense fallback={<Skeleton className="h-48" />}>
        <RouteMap {...props} />
      </Suspense>
    </div>
  );
}
