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

/**
 * The first collection we can promise: on the hour, at least an hour out so
 * there is time to bring the bike, between 7am and 8pm. Late in the evening
 * it is tomorrow at nine.
 */
export function firstSlot(now = Date.now()): { date: string; time: string } {
  const ist = new Date(now + 5.5 * 3_600_000);
  const today = ist.toISOString().slice(0, 10);
  const hour = ist.getUTCHours() + (ist.getUTCMinutes() > 0 ? 2 : 1);
  if (hour < 7) return { date: today, time: "09:00" };
  if (hour > 20) {
    const next = new Date(`${today}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    return { date: next.toISOString().slice(0, 10), time: "09:00" };
  }
  return { date: today, time: `${String(hour).padStart(2, "0")}:00` };
}
