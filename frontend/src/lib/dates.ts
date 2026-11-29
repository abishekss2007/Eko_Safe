/** Date helpers for the date strip and calendar. Dates are YYYY-MM-DD strings. */

/** How far back the calendar goes; matches the server's 90 days of hourly history. */
export const MAX_DAYS_BACK = 90;

/** Whole-day arithmetic on "YYYY-MM-DD" strings, in UTC so no time zone can shift the date. */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Today's date in the browser's time zone, as YYYY-MM-DD. */
export function browserToday(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** Short weekday name, e.g. "Mon". */
export function weekday(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(d.getTime()) ? isoDate : d.toLocaleDateString("en-IN", { weekday: "short" });
}

/** Short date, e.g. "3 Nov". */
export function shortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(d.getTime()) ? isoDate : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
