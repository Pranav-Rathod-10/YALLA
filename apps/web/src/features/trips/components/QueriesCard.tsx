import { Card } from '@/components/ui/Card';

/**
 * Host-only "Queries (n)" card. The list and reply flow are not designed yet (spec 7.14),
 * so it always shows the empty state until the backend has queries (GAP-11).
 */
export function QueriesCard() {
  return (
    <Card className="mx-[18px] p-4">
      <h2 className="font-display text-[17px] font-semibold">Queries (0)</h2>
      <p className="text-muted mt-1 text-sm">
        There are no queries yet! Queries sent by travellers will be shown here.
      </p>
    </Card>
  );
}
