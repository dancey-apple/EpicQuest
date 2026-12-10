/**
 * Calendar dates are plain "YYYY-MM-DD" strings. A quest belongs to a day in
 * its guild's time zone, not to an instant, so arithmetic is done on UTC
 * midnights to stay clear of daylight-saving shifts.
 */
export type DateString = string;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateString(value: string): value is DateString {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The calendar date it is at `now` in the given IANA time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): DateString {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function toUtc(date: DateString): number {
  return Date.UTC(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10)),
  );
}

const DAY_MS = 86_400_000;

export function addDays(date: DateString, days: number): DateString {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function diffDays(a: DateString, b: DateString): number {
  return Math.round((toUtc(b) - toUtc(a)) / DAY_MS);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(date: DateString): number {
  return new Date(toUtc(date)).getUTCDay();
}

export function formatDate(date: DateString, options: Intl.DateTimeFormatOptions = {}): string {
  return new Date(toUtc(date)).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
}
