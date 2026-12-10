import { formatDate, type DateString } from "@epicquest/shared";

/** The hour (0–23) it is right now in a time zone. */
export function hourIn(timeZone: string, now = new Date()): number {
  const hour = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(now);
  return Number(hour);
}

export function greeting(timeZone: string): string {
  const h = hourIn(timeZone);
  if (h < 5) return "Burning the midnight oil";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function longDate(date: DateString): string {
  return formatDate(date, { weekday: "long", month: "long", day: "numeric" });
}

export function shortDateTime(date: Date, timeZone: string): string {
  return date.toLocaleString("en-US", { timeZone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
