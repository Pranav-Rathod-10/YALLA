import { art, type ArtName } from '@yalla/shared';

import { cn } from '@/lib/cn';

/** One of the prototype's drawings. Decorative, so screen readers skip it. */
export function Art({ name, className }: { name: ArtName; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('pointer-events-none block [&>svg]:size-full', className)}
      // Our own fixed drawings from the shared package, never user content.
      dangerouslySetInnerHTML={{ __html: art[name] }}
    />
  );
}
