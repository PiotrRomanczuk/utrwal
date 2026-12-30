import { describe, expect, it } from "vitest";
import { isPublicPath } from "./public-paths";

describe("isPublicPath", () => {
  it.each(["/", "/test-poziomu", "/test-poziomu/", "/lekcje", "/czasowniki-nieregularne", "/polityka-prywatnosci"])("tracks %s", (path) => {
    expect(isPublicPath(path)).toBe(true);
  });

  it.each(["/u/demo", "/u/demo/cwiczenia/quiz", "/u/abc123", "/teacher", "/teacher/login", "/potwierdz/abc", "/wypisz/abc", "/social/1/1.png", "/czasowniki-nieregularne/graj", "/nie-ma-takiej"])(
    "never tracks %s",
    (path) => {
      expect(isPublicPath(path)).toBe(false);
    },
  );
});
