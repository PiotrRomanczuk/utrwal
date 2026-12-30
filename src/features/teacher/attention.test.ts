import { describe, expect, it } from "vitest";
import { attentionReasons, sortByAttention, type StudentOverview } from "./attention";

const now = new Date("2026-10-11T10:00:00Z");
const base: StudentOverview = {
  id: "1",
  firstName: "Gosia",
  grade: "kl. 7",
  levels: "B1",
  lastActivity: new Date("2026-10-10T16:00:00Z"),
  answers7d: 40,
  correct7d: 30,
  minutes7d: 25,
  homeworkDone: 3,
  homeworkTotal: 3,
  nextLessonDate: "2026-10-21",
  isNextLessonReady: true,
  hasPublishedLesson: true,
};

describe("attention", () => {
  it("is quiet for an active student with homework done", () => {
    expect(attentionReasons(base, now)).toEqual([]);
  });

  it("flags a week without practice and a student who never practised", () => {
    expect(attentionReasons({ ...base, lastActivity: new Date("2026-10-04T09:00:00Z") }, now)).toEqual(["brak ćwiczeń od 7+ dni"]);
    expect(attentionReasons({ ...base, lastActivity: null }, now)).toEqual(["jeszcze nie ćwiczył(a)"]);
  });

  it("flags open homework only when the lesson is today or tomorrow", () => {
    const open = { ...base, homeworkDone: 1, nextLessonDate: "2026-10-14" };
    expect(attentionReasons(open, now)).toEqual([]);
    expect(attentionReasons({ ...open, nextLessonDate: "2026-10-12" }, now)).toEqual(["lekcja jutro, praca domowa: 1/3"]);
    expect(attentionReasons({ ...open, nextLessonDate: "2026-10-09" }, now)).toEqual([]);
  });

  it("ignores students without a published lesson and sorts flagged ones first", () => {
    expect(attentionReasons({ ...base, hasPublishedLesson: false, lastActivity: null }, now)).toEqual([]);
    const sorted = sortByAttention([{ ...base, firstName: "Ala" }, { ...base, id: "2", firstName: "Zosia", lastActivity: null }], now);
    expect(sorted.map((student) => student.firstName)).toEqual(["Zosia", "Ala"]);
  });

  it("flags a lesson five days away or closer that is not ready, even before the first published lesson", () => {
    // now = Sunday 11.10; Wednesday 14.10 is 3 days away, 21.10 is 10 days away.
    const notReady = { ...base, isNextLessonReady: false };
    expect(attentionReasons({ ...notReady, nextLessonDate: "2026-10-14" }, now)).toEqual(["brak gotowej lekcji na śr 14.10"]);
    expect(attentionReasons({ ...notReady, nextLessonDate: "2026-10-16" }, now)).toEqual(["brak gotowej lekcji na pt 16.10"]);
    expect(attentionReasons({ ...notReady, nextLessonDate: "2026-10-17" }, now)).toEqual([]);
    expect(attentionReasons({ ...notReady, nextLessonDate: "2026-10-21" }, now)).toEqual([]);
    expect(attentionReasons({ ...notReady, nextLessonDate: null }, now)).toEqual([]);
    const brandNew = { ...notReady, hasPublishedLesson: false, lastActivity: null, nextLessonDate: "2026-10-14" };
    expect(attentionReasons(brandNew, now)).toEqual(["brak gotowej lekcji na śr 14.10"]);
    expect(attentionReasons({ ...brandNew, isNextLessonReady: true }, now)).toEqual([]);
  });
});
