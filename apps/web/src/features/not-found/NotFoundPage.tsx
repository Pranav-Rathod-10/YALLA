import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-[18px] text-center">
      <p className="font-display text-brand text-6xl font-bold">404</p>
      <h1 className="font-display text-[22px] font-semibold">Page not found</h1>
      <p className="text-muted text-sm">That page does not exist or has moved.</p>
      <Link
        to="/"
        className="bg-brand text-brand-ink mt-2 inline-flex min-h-11 items-center rounded-[14px] px-6 font-semibold"
      >
        Go home
      </Link>
    </div>
  );
}
