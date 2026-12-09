import { describe, expect, it } from "vitest";
import { addDays, diffDays, isDateString, todayIn, weekdayOf } from "./dates";
import { levelForXp, levelProgress, xpForLevel } from "./levels";
import { describeSchedule, maskToWeekdays, occurrenceIndex, occursOn, weekdaysToMask, type Schedule } from "./schedule";

describe("dates", () => {
  it("validates calendar dates", () => {
    expect(isDateString("2026-02-28")).toBe(true);
    expect(isDateString("2026-02-30")).toBe(false);
    expect(isDateString("2026-2-3")).toBe(false);
  });

  it("does arithmetic across month, year and DST boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
    expect(diffDays("2026-03-01", "2026-04-01")).toBe(31);
    expect(weekdayOf("2026-12-09")).toBe(3); // Wednesday
  });

  it("finds today in a time zone", () => {
    const instant = new Date("2026-12-09T03:00:00Z");
    expect(todayIn("UTC", instant)).toBe("2026-12-09");
    expect(todayIn("America/Los_Angeles", instant)).toBe("2026-12-08");
    expect(todayIn("Pacific/Auckland", instant)).toBe("2026-12-09");
  });
});

describe("levels", () => {
  it("uses a growing curve", () => {
    expect([1, 2, 3, 4, 5].map(xpForLevel)).toEqual([0, 50, 150, 300, 500]);
  });

  it("is the inverse of xpForLevel at every boundary", () => {
    for (let level = 1; level < 200; level++) {
      expect(levelForXp(xpForLevel(level))).toBe(level);
      if (level > 1) expect(levelForXp(xpForLevel(level) - 1)).toBe(level - 1);
    }
    expect(levelForXp(-20)).toBe(1);
  });

  it("reports progress through the current level", () => {
    expect(levelProgress(75)).toEqual({ level: 2, current: 25, needed: 100, fraction: 0.25 });
  });
});

describe("schedules", () => {
  const weekdays: Schedule = { type: "weekly", weekdays: [1, 3, 5], startDate: "2026-12-07", endDate: null };

  it("round-trips weekday masks", () => {
    expect(maskToWeekdays(weekdaysToMask([0, 3, 6]))).toEqual([0, 3, 6]);
  });

  it("knows which dates a schedule falls on", () => {
    const once: Schedule = { type: "once", weekdays: [], startDate: "2026-12-09", endDate: null };
    expect(occursOn(once, "2026-12-09")).toBe(true);
    expect(occursOn(once, "2026-12-10")).toBe(false);

    const daily: Schedule = { type: "daily", weekdays: [], startDate: "2026-12-09", endDate: "2026-12-11" };
    expect(occursOn(daily, "2026-12-08")).toBe(false);
    expect(occursOn(daily, "2026-12-11")).toBe(true);
    expect(occursOn(daily, "2026-12-12")).toBe(false);

    expect(occursOn(weekdays, "2026-12-09")).toBe(true); // Wed
    expect(occursOn(weekdays, "2026-12-10")).toBe(false); // Thu
  });

  it("counts occurrences so rotations are stable", () => {
    const daily: Schedule = { type: "daily", weekdays: [], startDate: "2026-12-01", endDate: null };
    expect(occurrenceIndex(daily, "2026-12-01")).toBe(0);
    expect(occurrenceIndex(daily, "2026-12-05")).toBe(4);

    // Mon 7th = 0, Wed 9th = 1, Fri 11th = 2, Mon 14th = 3, … Mon 21st = 6
    expect(occurrenceIndex(weekdays, "2026-12-07")).toBe(0);
    expect(occurrenceIndex(weekdays, "2026-12-09")).toBe(1);
    expect(occurrenceIndex(weekdays, "2026-12-11")).toBe(2);
    expect(occurrenceIndex(weekdays, "2026-12-14")).toBe(3);
    expect(occurrenceIndex(weekdays, "2026-12-21")).toBe(6);

    // Brute-force check across a long range.
    let count = 0;
    for (let d = "2026-12-07"; d < "2027-06-01"; d = addDays(d, 1)) {
      if (occursOn(weekdays, d)) {
        expect(occurrenceIndex(weekdays, d)).toBe(count);
        count++;
      }
    }
  });

  it("describes schedules in words", () => {
    expect(describeSchedule({ type: "weekly", weekdays: [5, 1, 2, 3, 4] })).toBe("Weekdays");
    expect(describeSchedule({ type: "weekly", weekdays: [1, 3] })).toBe("Mon, Wed");
  });
});
