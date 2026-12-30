import { describe, expect, it } from "vitest";
import { resolvePracticeScope } from "./scope";

const lessons = [{ id: "new" }, { id: "old" }];

describe("resolvePracticeScope", () => {
  it("defaults to the newest lesson, marked as not chosen", () => {
    expect(resolvePracticeScope(lessons, {})).toEqual({ lesson: { id: "new" }, isExplicit: false, query: "?lekcja=new" });
  });

  it("uses the lesson from the link", () => {
    expect(resolvePracticeScope(lessons, { lekcja: "old" })).toEqual({ lesson: { id: "old" }, isExplicit: true, query: "?lekcja=old" });
  });

  it("falls back to the newest lesson when the link names an unknown lesson", () => {
    expect(resolvePracticeScope(lessons, { lekcja: "gone" }).lesson).toEqual({ id: "new" });
  });

  it("opens every lesson only when asked", () => {
    expect(resolvePracticeScope(lessons, { zakres: "wszystko" })).toEqual({ lesson: undefined, isExplicit: true, query: "?zakres=wszystko" });
    expect(resolvePracticeScope(lessons, { zakres: "wszystko", lekcja: "old" }).lesson).toBeUndefined();
  });

  it("has nothing to scope to without lessons", () => {
    expect(resolvePracticeScope([], {})).toEqual({ lesson: undefined, isExplicit: false, query: "" });
  });

  it("takes the first value of a repeated parameter", () => {
    expect(resolvePracticeScope(lessons, { lekcja: ["old", "new"] }).lesson).toEqual({ id: "old" });
  });
});
