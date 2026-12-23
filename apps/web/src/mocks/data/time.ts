const IST_OFFSET_MIN = 330;

/** Calendar date (UTC fields) of "now + dayOffset" in Indian Standard Time. */
function istDate(dayOffset: number) {
  const shifted = new Date(Date.now() + (IST_OFFSET_MIN + dayOffset * 1440) * 60_000);
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth(), d: shifted.getUTCDate() };
}

/** ISO instant for `minutes` after midnight IST, `dayOffset` days from today. */
export function istInstant(dayOffset: number, minutes: number): string {
  const { y, m, d } = istDate(dayOffset);
  return new Date(Date.UTC(y, m, d) + (minutes - IST_OFFSET_MIN) * 60_000).toISOString();
}

export function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}
