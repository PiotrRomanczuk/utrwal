import { describe, expect, it } from "vitest";
import { isRetryAllowed, parseOnlyIds, RETRY_LOCK_HOURS, unlockedIds, withOnlyIds } from "./retry";

const A = "4f82ffee-f43f-4d67-9602-c07b8576205b";
const B = "aa08bfc2-70a9-49d0-8c40-fb16ffa04837";

describe("retry ids", () => {
  it("round-trips ids through the URL and keeps the lesson scope", () => {
    const href = withOnlyIds("/u/t/cwiczenia/luki?lekcja=x", [A, B, A]);
    expect(href).toBe(`/u/t/cwiczenia/luki?lekcja=x&tylko=${A},${B}`);
    expect(parseOnlyIds(`${A},${B}`)).toEqual(new Set([A, B]));
  });

  it("ignores junk and missing values", () => {
    expect(parseOnlyIds("drop table,1")).toBeUndefined();
    expect(parseOnlyIds(undefined)).toBeUndefined();
    expect(parseOnlyIds([A])).toBeUndefined();
    expect(parseOnlyIds(`${A},nope`)).toEqual(new Set([A]));
  });
});

describe("retry lock", () => {
  const now = new Date("2026-10-14T20:00:00Z");
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000);

  it("locks a mistake for RETRY_LOCK_HOURS", () => {
    expect(RETRY_LOCK_HOURS).toBe(20);
    expect(isRetryAllowed(hoursAgo(0), now)).toBe(false);
    expect(isRetryAllowed(hoursAgo(19.9), now)).toBe(false);
    expect(isRetryAllowed(hoursAgo(20), now)).toBe(true);
    expect(isRetryAllowed(hoursAgo(48), now)).toBe(true);
  });

  it("allows items with no recorded mistake", () => {
    expect(isRetryAllowed(undefined, now)).toBe(true);
  });

  it("keeps only the unlocked ids and reports when none are left", () => {
    const missed = new Map([[A, hoursAgo(1)], [B, hoursAgo(30)]]);
    expect(unlockedIds(new Set([A, B]), missed, now)).toEqual(new Set([B]));
    expect(unlockedIds(new Set([A]), missed, now)).toBeUndefined();
  });
});
