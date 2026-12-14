import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import type { TripDetailView } from '@/lib/api/assumed/trips';

/** "Travellers (n)" card: the host first with a Host pill, then each traveller (spec 7.4). */
export function TravellersCard({ trip }: { trip: TripDetailView }) {
  // The host always travels; list them first even if the API repeats them in `travellers`.
  const people = [
    { ...trip.host, role: 'Trip host' as const },
    ...trip.travellers
      .filter((t) => t.id !== trip.host.id)
      .map((t) => ({ ...t, role: 'Traveller' as const })),
  ];
  return (
    <Card className="mx-[18px] p-4">
      <h2 className="font-display mb-2 text-[17px] font-semibold">Travellers ({people.length})</h2>
      <ul className="flex flex-col gap-3">
        {people.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3">
            <Avatar name={p.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold">{p.name}</p>
              <p className="text-muted text-xs">{p.role}</p>
            </div>
            {i === 0 ? <Pill tone="host">Host</Pill> : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}
