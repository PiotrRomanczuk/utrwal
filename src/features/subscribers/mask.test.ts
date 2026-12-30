import { describe, expect, it } from "vitest";
import { maskEmail } from "./mask";

describe("maskEmail", () => {
  it("keeps the first and last letter and the domain", () => {
    expect(maskEmail("ola.kowalska@gmail.com")).toBe("o***a@gmail.com");
  });

  it("hides a short name almost fully", () => {
    expect(maskEmail("jo@wp.pl")).toBe("j***@wp.pl");
  });

  it("never echoes something that is not an address", () => {
    expect(maskEmail("nonsense")).toBe("***");
  });
});
