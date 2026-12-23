import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import type { Schemas } from '@yalla/api-client';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accepted travellers other than the host. */
  travellers: Schemas['UserSummary'][];
  cohostId: string | null;
  busy?: boolean;
  onPick: (user: Schemas['UserSummary']) => void;
  onRemove: () => void;
};

/** Pick a traveller to make co-host (spec 8.7). */
export function CohostSheet({
  open,
  onOpenChange,
  travellers,
  cohostId,
  busy,
  onPick,
  onRemove,
}: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Add Co-host" size="half">
      <div className="flex flex-col gap-3 pt-2">
        {travellers.length === 0 ? (
          <p className="text-muted text-sm">Travellers appear here once you accept requests.</p>
        ) : (
          <ul className="flex flex-col">
            {travellers.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPick(t)}
                  className="flex min-h-14 w-full items-center gap-3 text-left"
                >
                  <Avatar name={t.name} />
                  <span className="flex-1 text-base font-semibold">{t.name}</span>
                  {t.id === cohostId ? <span className="text-muted text-xs">Co-host</span> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
        {cohostId ? (
          <Button variant="danger" block disabled={busy} onClick={onRemove}>
            Remove co-host
          </Button>
        ) : null}
      </div>
    </Sheet>
  );
}
