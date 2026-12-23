import { Snowflake } from 'lucide-react';

/** Banner shown on top of a completed trip's board (spec 7.12). */
export function FrozenBanner() {
  return (
    <div
      role="status"
      className="bg-frozen-bg text-frozen-ink flex items-center justify-center gap-2 px-[18px] py-2.5 text-sm font-semibold"
    >
      <Snowflake aria-hidden="true" className="size-4" />
      Channel is frozen
    </div>
  );
}

/** Stands in for the message box once the board is frozen. */
export function FrozenInput() {
  return (
    <div className="bg-surface-gray sticky bottom-0 mx-auto w-full max-w-[480px] px-[18px] pt-3 pb-[max(env(safe-area-inset-bottom),16px)] shadow-[0_-8px_24px_rgb(0_0_0/0.06)]">
      <input
        disabled
        readOnly
        aria-label="Message"
        placeholder="Chat is unavailable in this channel"
        className="border-line bg-surface-gray text-subtle h-12 w-full cursor-not-allowed rounded-full border px-4 text-base"
      />
    </div>
  );
}
