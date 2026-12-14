import { Plus } from 'lucide-react';
import { Link } from 'react-router';

/** Floating green POST A TRIP button above the tab bar (spec 7.3). */
export function PostTripButton() {
  return (
    <Link
      to="/post-trip"
      className="bg-brand text-brand-ink active:bg-brand-pressed sticky bottom-[calc(22px+68px+14px+env(safe-area-inset-bottom))] z-10 -mt-2 flex h-12 items-center gap-2 self-end rounded-full px-5 text-sm font-bold tracking-wide uppercase shadow-[0_8px_24px_rgb(0_0_0/0.18)]"
    >
      <Plus aria-hidden="true" className="size-5" />
      Post a trip
    </Link>
  );
}
