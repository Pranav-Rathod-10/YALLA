import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy?: boolean;
  onDelete: () => void;
};

/** Confirmation before a host deletes a trip (spec 8.6). */
export function DeleteTripSheet({ open, onOpenChange, busy, onDelete }: Props) {
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Delete this trip?"
      size="half"
      scrim="dark"
    >
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-muted text-sm">
          Everyone on the trip will be told it was cancelled, and the Trip Board will close. This
          cannot be undone.
        </p>
        <Button variant="danger" block disabled={busy} onClick={onDelete}>
          Delete Trip
        </Button>
        <Button variant="secondary" block onClick={() => onOpenChange(false)}>
          Keep trip
        </Button>
      </div>
    </Sheet>
  );
}
