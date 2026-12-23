import { ChevronRight, Link2 } from 'lucide-react';
import { useState } from 'react';

import { Card } from '@/components/ui/Card';
import { InviteSheet } from '@/features/manage/components/InviteSheet';

/** Host-only row for people who are not on Yalla yet; opens the Invite sheet (spec 7.14). */
export function InviteRow({ tripId }: { tripId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Card className="mx-[18px]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left"
        >
          <Link2 aria-hidden="true" className="text-brand size-6" />
          <span className="flex-1">
            <span className="block text-base font-semibold">Know someone not on Yalla yet?</span>
            <span className="text-muted block text-sm">Send them a link to this trip.</span>
          </span>
          <ChevronRight aria-hidden="true" className="text-subtle size-5" />
        </button>
      </Card>
      <InviteSheet open={open} onOpenChange={setOpen} tripId={tripId} />
    </>
  );
}
