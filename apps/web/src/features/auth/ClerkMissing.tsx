/** Shown instead of the app when no Clerk publishable key is configured. */
export function ClerkMissing() {
  return (
    <div className="flex min-h-dvh flex-col justify-center gap-3 px-[18px]">
      <h1 className="font-display text-[22px] font-semibold">Clerk is not configured</h1>
      <p className="text-muted text-sm">
        Sign-in needs your Clerk publishable key. Add it to{' '}
        <code className="bg-surface rounded px-1">apps/web/.env.local</code> and restart the dev
        server:
      </p>
      <pre className="bg-surface border-line overflow-x-auto rounded-xl border p-3 text-xs">
        VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
      </pre>
      <p className="text-muted text-sm">
        Use the publishable key only. The secret key never goes in the web app.
      </p>
    </div>
  );
}
