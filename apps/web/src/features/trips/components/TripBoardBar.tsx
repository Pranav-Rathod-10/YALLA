import { Link } from 'react-router';

/** Fixed bottom Trip Board button for travellers and hosts (spec 7.10). */
export function TripBoardBar({ tripId }: { tripId: string }) {
  return (
    <div className="bg-surface-gray fixed inset-x-0 bottom-0 z-10 mx-auto w-full max-w-[480px] px-[18px] pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-8px_24px_rgb(0_0_0/0.06)]">
      <Link
        to={`/trips/${tripId}/board`}
        className="bg-brand text-brand-ink active:bg-brand-pressed inline-flex min-h-12 w-full items-center justify-center rounded-[14px] px-6 text-base font-semibold"
      >
        Trip Board
      </Link>
    </div>
  );
}
