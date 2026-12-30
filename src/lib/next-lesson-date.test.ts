import { describe, expect, it } from "vitest";
import { nextLessonDate, parseLessonTime, upcomingLessonDate, weekdayOf } from "./next-lesson-date";

const WEDNESDAY = 3;
const SUNDAY = 0;

describe("nextLessonDate", () => {
  it("returns the coming weekday from earlier in the week", () => {
    // Monday 19.10.2026, 10:00 in Warsaw.
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-19T08:00:00Z"))).toBe("2026-10-21");
    expect(weekdayOf("2026-10-21")).toBe(WEDNESDAY);
  });

  it("keeps today until the lesson has ended, then jumps a week", () => {
    // Wednesday 21.10 (CEST, UTC+2): 19:00 is during an 18:30 lesson, 19:30 is after it.
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-21T17:00:00Z"), "Europe/Warsaw", "18:30")).toBe("2026-10-21");
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-21T17:30:00Z"), "Europe/Warsaw", "18:30")).toBe("2026-10-28");
    // Without a time the whole day counts.
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-21T21:00:00Z"))).toBe("2026-10-21");
  });

  it("uses the Warsaw calendar day late in the evening UTC", () => {
    // 22:30 UTC on Tuesday is already Wednesday 00:30 in Warsaw.
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-20T22:30:00Z"), "Europe/Warsaw", "18:30")).toBe("2026-10-21");
  });

  it("survives the switch to winter time on 25.10.2026", () => {
    // 00:30 CEST on Sunday 25.10, before the clocks go back at 03:00.
    expect(nextLessonDate(SUNDAY, new Date("2026-10-24T22:30:00Z"))).toBe("2026-10-25");
    // Saturday 24.10 23:30 CEST → next Wednesday after the change.
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-24T21:30:00Z"), "Europe/Warsaw", "18:30")).toBe("2026-10-28");
    // Wednesday 28.10 in CET (UTC+1): 17:20 UTC is 18:20, before the lesson; 18:40 UTC is 19:40, after it.
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-28T17:20:00Z"), "Europe/Warsaw", "18:30")).toBe("2026-10-28");
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-28T18:40:00Z"), "Europe/Warsaw", "18:30")).toBe("2026-11-04");
    // 23:30 UTC on 28.10 is already Thursday 00:30 in Warsaw.
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-28T23:30:00Z"))).toBe("2026-11-04");
  });

  it("rejects an impossible weekday and ignores a malformed time", () => {
    expect(() => nextLessonDate(7, new Date())).toThrow(RangeError);
    expect(parseLessonTime("18:30")).toBe(1110);
    expect(parseLessonTime("6:30")).toBeNull();
    expect(nextLessonDate(WEDNESDAY, new Date("2026-10-21T21:00:00Z"), "Europe/Warsaw", "late")).toBe("2026-10-21");
  });
});

describe("upcomingLessonDate", () => {
  const now = new Date("2026-10-21T08:00:00Z");

  it("prefers a manual date that is still ahead, otherwise the weekday", () => {
    expect(upcomingLessonDate({ nextLessonDate: "2026-10-23", lessonWeekday: WEDNESDAY, lessonTime: "18:30" }, now)).toBe("2026-10-23");
    expect(upcomingLessonDate({ nextLessonDate: "2026-10-14", lessonWeekday: WEDNESDAY, lessonTime: "18:30" }, now)).toBe("2026-10-21");
    expect(upcomingLessonDate({ nextLessonDate: null, lessonWeekday: null, lessonTime: null }, now)).toBeNull();
  });
});
