/** Red TRIP FULL stamp that replaces the seat count (spec 7.10). */
export function FullStamp() {
  return (
    <span
      role="img"
      aria-label="Trip full"
      className="border-danger text-danger inline-block -rotate-6 rounded-md border-2 px-2 py-0.5 text-sm font-extrabold tracking-widest"
    >
      TRIP FULL
    </span>
  );
}
