/**
 * Today in India, `YYYY-MM-DD`.
 *
 * Railway's containers are UTC: between midnight and half past five in
 * Guwahati, `toISOString()` still says yesterday. Shifting by the offset
 * first gives the same answer on the server and in the browser.
 */
export function istToday(): string {
  return new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(s: string): boolean {
  if (!ISO_DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

/**
 * The dates from a `?from=…&to=…` search, or null if there is no usable
 * pair.
 *
 * Forgiving where the intent is plain: a range typed backwards is turned
 * round rather than refused, and a missing return date means the same day.
 * A date in the past, or one that is not a date, gives null — the page then
 * shows the plain fleet rather than an error about a URL.
 */
export function parseRange(
  from: string | undefined,
  to: string | undefined,
  today = istToday(),
): { from: string; to: string } | null {
  if (!from || !isRealDate(from)) return null;
  const end = to && isRealDate(to) ? to : from;
  const [a, b] = from <= end ? [from, end] : [end, from];
  if (a < today) return null;
  return { from: a, to: b };
}

/** The window the availability API is asked about: 9am to 6pm, IST. */
export function rangeWindow(range: { from: string; to: string }) {
  return {
    startsAt: `${range.from}T09:00:00+05:30`,
    endsAt: `${range.to}T18:00:00+05:30`,
  };
}

/** `2026-12-24` -> `24 Dec`. */
export function shortDate(s: string): string {
  return new Date(`${s}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
