import { Button } from '@/components/ui/Button';
import { toast } from '@/components/ui/Toaster';

/** Fixed bottom Trip Board button for travellers and hosts (spec 7.10). */
export function TripBoardBar() {
  return (
    <div className="bg-surface-gray fixed inset-x-0 bottom-0 z-10 mx-auto w-full max-w-[480px] px-[18px] pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-8px_24px_rgb(0_0_0/0.06)]">
      {/* Becomes a link to the Trip Board screen when that screen is built. */}
      <Button block onClick={() => toast('Trip Board is coming soon')}>
        Trip Board
      </Button>
    </div>
  );
}
