import type { ScheduleType } from "./constants";
import { diffDays, weekdayOf, type DateString } from "./dates";

export interface Schedule {
  type: ScheduleType;
  /** Weekday numbers (0 = Sunday) for weekly schedules. */
  weekdays: number[];
  startDate: DateString;
  endDate: DateString | null;
}

/** Packs weekday numbers into a bitmask for storage (bit 0 = Sunday). */
export function weekdaysToMask(days: number[]): number {
  return days.reduce((mask, d) => (d >= 0 && d <= 6 ? mask | (1 << d) : mask), 0);
}

export function maskToWeekdays(mask: number): number[] {
  const days: number[] = [];
  for (let d = 0; d < 7; d++) if (mask & (1 << d)) days.push(d);
  return days;
}

export function occursOn(schedule: Schedule, date: DateString): boolean {
  if (date < schedule.startDate) return false;
  if (schedule.endDate && date > schedule.endDate) return false;
  switch (schedule.type) {
    case "once":
      return date === schedule.startDate;
    case "daily":
      return true;
    case "weekly":
      return schedule.weekdays.includes(weekdayOf(date));
  }
}

/**
 * How many times the schedule has occurred before `date` (0 for the first
 * occurrence). Rotating quests use this to pick whose turn it is, so the
 * answer is the same no matter when it is asked.
 */
export function occurrenceIndex(schedule: Schedule, date: DateString): number {
  const days = diffDays(schedule.startDate, date);
  if (days <= 0) return 0;
  switch (schedule.type) {
    case "once":
      return 0;
    case "daily":
      return days;
    case "weekly": {
      if (schedule.weekdays.length === 0) return 0;
      const fullWeeks = Math.floor(days / 7);
      let count = fullWeeks * schedule.weekdays.length;
      const startDay = weekdayOf(schedule.startDate);
      for (let i = 0; i < days % 7; i++) {
        if (schedule.weekdays.includes((startDay + i) % 7)) count++;
      }
      return count;
    }
  }
}

export function describeSchedule(schedule: Pick<Schedule, "type" | "weekdays">): string {
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  switch (schedule.type) {
    case "once":
      return "One time";
    case "daily":
      return "Every day";
    case "weekly": {
      const days = [...schedule.weekdays].sort((a, b) => a - b);
      if (days.length === 7) return "Every day";
      if (days.join() === "1,2,3,4,5") return "Weekdays";
      if (days.join() === "0,6") return "Weekends";
      return days.map((d) => names[d]).join(", ");
    }
  }
}
