import { Button } from '@/components/ui/Button';

/** Shown when Clerk's script cannot be loaded (offline, blocked network, ad blocker). */
export function AuthLoadFailed() {
  return (
    <div
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 px-[18px] text-center"
    >
      <h1 className="font-display text-[22px] font-semibold">Can't reach sign-in</h1>
      <p className="text-muted max-w-xs text-sm">
        Check your connection, or disable any content blocker for this site, then try again.
      </p>
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </div>
  );
}
