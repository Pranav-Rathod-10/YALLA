import { Bell, ChevronDown } from 'lucide-react';
import { Link } from 'react-router';

type Props = {
  /** Full name; the first letter is shown in the avatar and the first word in the greeting.
   * Leave undefined while the profile is loading to show placeholders. */
  name?: string;
  /** City shown under the greeting, e.g. "Panjim, Goa". */
  city?: string;
  /** Shows a dot on the bell. */
  unread?: boolean;
};

/** Shared header of the four tab screens (spec section 6). */
export function AppHeader({ name, city, unread }: Props) {
  const loading = !name?.trim();
  const firstName = name?.trim().split(/\s+/)[0] ?? '';
  const initial = firstName.charAt(0).toUpperCase();

  return (
    <header
      aria-busy={loading}
      className="flex items-center gap-3 bg-surface px-[18px] pt-[max(env(safe-area-inset-top),12px)] pb-3"
    >
      <Link
        to="/profile"
        aria-label="Profile"
        className="bg-brand-tint text-brand-deep font-display flex size-11 shrink-0 items-center justify-center rounded-full text-lg font-semibold"
      >
        {initial}
      </Link>
      <div className="min-w-0 flex-1">
        {loading ? (
          <div aria-hidden="true" className="flex flex-col gap-1.5">
            <div className="bg-line h-4 w-28 animate-pulse rounded" />
            <div className="bg-line h-3 w-20 animate-pulse rounded" />
          </div>
        ) : (
          <p className="truncate text-[19px] leading-6 font-semibold">Hey {firstName}!</p>
        )}
        {!loading && city ? (
          <p className="text-brand flex items-center gap-0.5 text-sm font-medium">
            <span className="truncate">{city}</span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
          </p>
        ) : null}
      </div>
      <Link
        to="/alerts"
        aria-label={unread ? 'Alerts, new' : 'Alerts'}
        className="relative flex size-11 shrink-0 items-center justify-center rounded-full"
      >
        <Bell aria-hidden="true" className="size-6" />
        {unread ? (
          <span className="bg-heart-on ring-surface absolute top-2.5 right-2.5 size-2.5 rounded-full ring-2" />
        ) : null}
      </Link>
    </header>
  );
}
