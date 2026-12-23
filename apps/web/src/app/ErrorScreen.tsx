import { Link, useRouteError } from 'react-router';

/** Shown when a screen crashes or a page file fails to load (proposal 0002). */
export function ErrorScreen() {
  const error = useRouteError();
  // Details stay in the console for developers, never on screen.
  if (error) console.error(error);
  return (
    <div
      role="alert"
      className="flex min-h-dvh flex-col items-center justify-center gap-3 px-[18px] text-center"
    >
      <h1 className="font-display text-[22px] font-semibold">Something went wrong</h1>
      <p className="text-muted max-w-xs text-sm">
        Try again. If it keeps happening, check your connection.
      </p>
      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bg-brand text-brand-ink inline-flex min-h-11 items-center rounded-[14px] px-6 font-semibold"
        >
          Try again
        </button>
        <Link
          to="/"
          className="border-line bg-surface inline-flex min-h-11 items-center rounded-[14px] border px-6 font-semibold"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
