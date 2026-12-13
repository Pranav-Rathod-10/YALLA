import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toaster';

/** Fixed bottom bar for visitors: Send Query and Request to Join (spec 7.4). */
export function VisitorBar() {
  return (
    <div className="bg-surface-gray fixed inset-x-0 bottom-0 z-10 mx-auto flex w-full max-w-[480px] gap-3 px-[18px] pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-8px_24px_rgb(0_0_0/0.06)]">
      <Button
        variant="secondary"
        className="flex-1"
        onClick={() => toast('Queries are not available yet')}
      >
        Send Query
      </Button>
      <Button className="flex-1">Request to Join</Button>
    </div>
  );
}
