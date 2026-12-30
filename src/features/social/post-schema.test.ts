import { describe, expect, it } from "vitest";
import { postInput } from "./post-schema";

const base = { topic: "t", caption: "c", hashtags: [] };

describe("social post schema", () => {
  it("defaults the theme to light", () => {
    const post = postInput.parse({ ...base, format: "single", slides: [{ kind: "cta" }] });
    expect(post.theme).toBe("light");
  });

  it("accepts a reel only as one cover slide", () => {
    expect(postInput.safeParse({ ...base, format: "reel", theme: "dark", slides: [{ kind: "cover", title: "Chef to nie szef." }] }).success).toBe(true);
    expect(postInput.safeParse({ ...base, format: "reel", slides: [{ kind: "cta" }] }).success).toBe(false);
    expect(postInput.safeParse({ ...base, format: "reel", slides: [{ kind: "cover", title: "a" }, { kind: "cta" }] }).success).toBe(false);
  });

  it("keeps the quiz answer inside the options, with or without reveal", () => {
    const quiz = { kind: "quiz", question: "q", options: ["a", "b"], answer: 1 };
    expect(postInput.safeParse({ ...base, format: "single", slides: [{ ...quiz, reveal: true }] }).success).toBe(true);
    expect(postInput.safeParse({ ...base, format: "single", slides: [{ ...quiz, answer: 2 }] }).success).toBe(false);
  });
});
