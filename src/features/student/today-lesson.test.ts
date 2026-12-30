import { describe, expect, it } from "vitest";
import { taskListTitle, todayLesson } from "./today-lesson";

const lessons = [
  { id: "today", lessonDate: "2026-10-28" },
  { id: "old", lessonDate: "2026-10-14" },
];

describe("todayLesson", () => {
  it("returns the published lesson dated today", () => {
    expect(todayLesson(lessons, "2026-10-28", "2026-10-28")).toEqual({ kind: "ready", lesson: lessons[0] });
  });

  it("finds today's lesson even when the schedule has no lesson day", () => {
    expect(todayLesson(lessons, null, "2026-10-28")).toEqual({ kind: "ready", lesson: lessons[0] });
  });

  it("waits on the lesson day when nothing is published yet", () => {
    expect(todayLesson([lessons[1]], "2026-10-28", "2026-10-28")).toEqual({ kind: "waiting" });
  });

  it("is null on other days", () => {
    expect(todayLesson([lessons[1]], "2026-11-04", "2026-10-28")).toBeNull();
    expect(todayLesson([], null, "2026-10-28")).toBeNull();
  });
});

describe("taskListTitle", () => {
  const ready = { kind: "ready", lesson: lessons[0] } as const;

  it("names today's homework when tasks come from today's lesson", () => {
    expect(taskListTitle(ready, "today")).toBe("Praca domowa z dzisiejszej lekcji");
  });

  it("keeps the default for an older lesson, a waiting day or no lesson day", () => {
    expect(taskListTitle(ready, "old")).toBeUndefined();
    expect(taskListTitle({ kind: "waiting" }, "old")).toBeUndefined();
    expect(taskListTitle(null, "old")).toBeUndefined();
  });
});
