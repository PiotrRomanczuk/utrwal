import { describe, expect, it } from "vitest";
import { MAX_ANSWER_LENGTH, parseAnswer } from "./task-answer";

const id = "5f0c1d52-8a43-4f6e-9c1b-0a1b2c3d4e5f";

describe("parseAnswer", () => {
  it("trims and keeps the text", () => {
    expect(parseAnswer(id, "  I wish I had more time.  ")).toEqual({ taskId: id, text: "I wish I had more time." });
  });

  it("keeps spelling mistakes and line breaks untouched", () => {
    expect(parseAnswer(id, "if i wuld go\nI wish")?.text).toBe("if i wuld go\nI wish");
  });

  it("rejects empty or blank text", () => {
    expect(parseAnswer(id, "")).toBeNull();
    expect(parseAnswer(id, "  \n ")).toBeNull();
  });

  it("rejects text over the limit but accepts exactly the limit", () => {
    expect(parseAnswer(id, "a".repeat(MAX_ANSWER_LENGTH))).not.toBeNull();
    expect(parseAnswer(id, "a".repeat(MAX_ANSWER_LENGTH + 1))).toBeNull();
  });

  it("rejects a malformed task id and non-string input", () => {
    expect(parseAnswer("nope", "text")).toBeNull();
    expect(parseAnswer(id, 42)).toBeNull();
    expect(parseAnswer(undefined, undefined)).toBeNull();
  });
});
