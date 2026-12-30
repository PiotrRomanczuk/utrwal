import { describe, expect, it } from "vitest";
import { buildTimeline, type ActivityEvent } from "./activity-text";

const at = (iso: string, name: string, props: Record<string, unknown> = {}, lessonDate: string | null = null): ActivityEvent => ({
  occurredAt: new Date(iso),
  name,
  props,
  lessonDate,
});

describe("buildTimeline", () => {
  it("turns a session into readable lines, newest day first, in Warsaw time", () => {
    const timeline = buildTimeline([
      at("2026-10-08T16:00:00Z", "session_start", { device: "desktop" }),
      at("2026-10-09T16:02:00Z", "session_start", { device: "mobile" }),
      at("2026-10-09T16:03:00Z", "lesson_opened", {}, "2026-10-09"),
      at("2026-10-09T16:04:00Z", "game_started", { game: "quiz" }),
      at("2026-10-09T16:06:00Z", "round_finished", { game: "quiz", score: 7, total: 10, seconds: 130, isReview: true }),
      at("2026-10-09T16:07:00Z", "round_abandoned", { game: "luki", answered: 1, isReview: false }),
      at("2026-10-09T16:08:00Z", "audio_played", { where: "vocab" }),
      at("2026-10-09T16:08:10Z", "audio_played", { where: "verb" }),
      at("2026-10-09T16:08:20Z", "audio_played", { where: "verb" }),
      at("2026-10-09T16:09:00Z", "task_toggled", { isDone: true }, "2026-10-09"),
    ]);
    expect(timeline.map((day) => day.day)).toEqual(["2026-10-09", "2026-10-08"]);
    expect(timeline[0].lines).toEqual([
      { time: "18:02", text: "Wejście na stronę · telefon", tone: "visit" },
      { time: "18:03", text: "Otwarta lekcja 09.10", tone: "visit" },
      { time: "18:06", text: "Quiz: 7/10 · 2 min · powtórka dnia", tone: "practice" },
      { time: "18:07", text: "Luki i poprawianie błędów: przerwane po 1 odpowiedzi", tone: "practice" },
      { time: "18:08", text: "Odsłuchy ×3", tone: "practice" },
      { time: "18:09", text: "Praca domowa (lekcja 09.10): zadanie zrobione", tone: "done" },
    ]);
  });
});

describe("day summary", () => {
  it("sums the student's day into one line and folds repeated detail lines", () => {
    const [day] = buildTimeline([
      at("2026-10-15T15:00:00Z", "session_start", { device: "desktop" }),
      at("2026-10-15T15:01:00Z", "lesson_opened", {}, "2026-10-14"),
      at("2026-10-15T15:02:00Z", "lesson_opened", {}, "2026-10-14"),
      at("2026-10-15T15:03:00Z", "lesson_opened", {}, "2026-10-14"),
      at("2026-10-15T15:05:00Z", "round_finished", { game: "quiz", score: 7, total: 10, seconds: 300 }),
      at("2026-10-15T15:10:00Z", "round_finished", { game: "quiz", score: 3, total: 5, seconds: 180 }),
      at("2026-10-15T15:11:00Z", "audio_played", { where: "vocab" }),
      at("2026-10-15T15:12:00Z", "task_toggled", { isDone: true }, "2026-10-14"),
      at("2026-10-15T17:00:00Z", "session_start", { device: "mobile" }),
    ]);
    expect(day.summary).toBe("2 wejścia · 8 min ćwiczeń · Quiz 10/15 · odsłuchy 1 · praca domowa: 1 zadanie");
    expect(day.lines.filter((line) => line.text.startsWith("Otwarta"))).toEqual([{ time: "17:01", text: "Otwarta lekcja 14.10 ×3", tone: "visit" }]);
  });
});

describe("plural", () => {
  it("uses Polish count forms", async () => {
    const { plural } = await import("./activity-summary");
    expect([1, 2, 5, 12, 22, 25].map((n) => plural(n, "wejście", "wejścia", "wejść"))).toEqual(["1 wejście", "2 wejścia", "5 wejść", "12 wejść", "22 wejścia", "25 wejść"]);
  });
});
