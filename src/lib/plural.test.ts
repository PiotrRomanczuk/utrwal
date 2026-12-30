import { describe, expect, it } from "vitest";
import { plural, WORDS } from "./plural";

describe("plural", () => {
  it("picks the Polish form for the number", () => {
    expect(plural(1, WORDS)).toBe("1 słówko");
    expect(plural(3, WORDS)).toBe("3 słówka");
    expect(plural(5, WORDS)).toBe("5 słówek");
    expect(plural(12, WORDS)).toBe("12 słówek");
    expect(plural(22, WORDS)).toBe("22 słówka");
    expect(plural(0, WORDS)).toBe("0 słówek");
  });
});
