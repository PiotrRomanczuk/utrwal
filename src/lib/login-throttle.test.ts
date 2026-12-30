import { describe, expect, it } from "vitest";
import { clientKey, createThrottle } from "./login-throttle";

describe("login throttle", () => {
  it("blocks after the limit and frees the key once the window passes", () => {
    const throttle = createThrottle(3, 1000);
    for (let i = 0; i < 3; i++) throttle.recordFailure("a", 100 + i);
    expect(throttle.isBlocked("a", 200)).toBe(true);
    expect(throttle.isBlocked("b", 200)).toBe(false);
    expect(throttle.isBlocked("a", 1101)).toBe(false);
  });

  it("counts only failures inside the window", () => {
    const throttle = createThrottle(2, 1000);
    throttle.recordFailure("a", 0);
    throttle.recordFailure("a", 1500);
    expect(throttle.isBlocked("a", 1600)).toBe(false);
  });

  it("prefers the Cloudflare client address", () => {
    expect(clientKey(new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" }))).toBe("1.1.1.1");
    expect(clientKey(new Headers({ "x-forwarded-for": "2.2.2.2, 10.0.0.1" }))).toBe("2.2.2.2");
    expect(clientKey(new Headers())).toBe("unknown");
  });
});
