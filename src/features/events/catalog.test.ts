import { describe, expect, it } from "vitest";
import { parseStudentEvent } from "./catalog";

describe("parseStudentEvent", () => {
  it("accepts known events with their exact props", () => {
    expect(parseStudentEvent("round_finished", { game: "quiz", isReview: false, score: 7, total: 10, seconds: 95 })).toEqual({
      name: "round_finished",
      props: { game: "quiz", isReview: false, score: 7, total: 10, seconds: 95 },
    });
    expect(parseStudentEvent("audio_played", { where: "dictation" })?.name).toBe("audio_played");
  });

  it("drops unknown names, bad values and extra fields", () => {
    expect(parseStudentEvent("teacher_login", {})).toBeNull();
    expect(parseStudentEvent("round_finished", { game: "poker", isReview: false, score: 1, total: 1, seconds: 1 })).toBeNull();
    expect(parseStudentEvent("session_start", { device: "fridge" })).toBeNull();
    expect(parseStudentEvent("lesson_opened", { answer: "secret" })).toEqual({ name: "lesson_opened", props: {} });
  });
});
