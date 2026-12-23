import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { toast } from '@/components/ui/Toaster';
import { shareLink } from '@/lib/share';

/** Share link of a trip. ASSUMED format (GAP-12): `https://<web-domain>/t/{id}`. */
export const tripLink = (tripId: string) => `${window.location.origin}/t/${tripId}`;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
};

/** Invite sheet with a copyable trip link (spec 8.8). */
export function InviteSheet({ open, onOpenChange, tripId }: Props) {
  const link = tripLink(tripId);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast('Link copied');
      onOpenChange(false);
    } catch {
      toast('Could not copy the link. Copy it from the box above.');
    }
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Invite" size="half">
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-muted text-sm">
          Anyone with this link can open your trip and ask to join.
        </p>
        <input
          readOnly
          aria-label="Trip link"
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          className="border-line bg-surface-gray min-h-12 w-full rounded-[14px] border px-3 text-sm"
        />
        <Button block onClick={() => void shareLink(`/t/${tripId}`, 'Join my ride on Yalla')}>
          Share
        </Button>
        <Button block variant="secondary" onClick={() => void copy()}>
          Copy link
        </Button>
      </div>
    </Sheet>
  );
}
