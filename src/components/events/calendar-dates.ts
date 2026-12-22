/**
 * Calendar arithmetic on ISO date strings, in UTC.
 *
 * Every event date on the site is a `YYYY-MM-DD` string, and every
 * comparison is string-on-string. Doing the month grid in UTC keeps a
 * visitor in Los Angeles from seeing Hornbill start on the 30th of November.
 */

export type MonthKey = string; // "2026-12"

export function monthOf(iso: string): MonthKey {
  return iso.slice(0, 7);
}

export function shiftMonth(month: MonthKey, by: number): MonthKey {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * The 42 days a month view shows, Monday first: the tail of the previous
 * month, the month, and the head of the next, always six rows so the grid
 * does not change height as you page through the year.
 */
export function monthGrid(month: MonthKey): string[] {
  const first = `${month}-01`;
  const weekday = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const start = addDaysISO(first, -weekday);
  return Array.from({ length: 42 }, (_, i) => addDaysISO(start, i));
}

const MONTH_LONG = new Intl.DateTimeFormat("en-IN", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const MONTH_SHORT = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  timeZone: "UTC",
});
const DAY_LONG = new Intl.DateTimeFormat("en-IN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const DAY_SHORT = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);

export const formatMonthLong = (month: MonthKey) =>
  MONTH_LONG.format(at(`${month}-01`));
export const formatMonthShort = (month: MonthKey) =>
  MONTH_SHORT.format(at(`${month}-01`));
export const formatDayLong = (iso: string) => DAY_LONG.format(at(iso));
export const formatDayShort = (iso: string) => DAY_SHORT.format(at(iso));

/** "1–10 Dec", "28 Feb – 3 Mar", "14 Jan". */
export function formatSpan(start: string, end: string): string {
  if (start === end) return formatDayShort(start);
  if (monthOf(start) === monthOf(end)) {
    return `${Number(start.slice(8))}–${formatDayShort(end)}`;
  }
  return `${formatDayShort(start)} – ${formatDayShort(end)}`;
}
