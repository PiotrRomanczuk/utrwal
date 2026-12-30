import { describe, expect, it } from "vitest";
import { applyLive, initialLiveState, snapshotAgeLabel } from "./live-state";
import type { SnapshotEvent } from "./protocol";

const snapshot = (path: string): SnapshotEvent => ({ type: "snapshot", path, html: "<html></html>", width: 390, height: 844, scrollX: 0, scrollY: 0 });

describe("live view state", () => {
  it("shows the latest typing and played speech", () => {
    let state = applyLive(initialLiveState, { type: "input", field: "Odpowiedź", value: "wor" }, 1, 100);
    state = applyLive(state, { type: "input", field: "Odpowiedź", value: "worn" }, 2, 200);
    state = applyLive(state, { type: "audio", text: "internship", isSlow: false }, 3, 300);
    expect(state.typed).toEqual({ field: "Odpowiedź", value: "worn", at: 200 });
    expect(state.played).toEqual({ text: "internship", isSlow: false, at: 300 });
  });

  it("forgets typing when she moves to another page", () => {
    let state = applyLive(initialLiveState, snapshot("/u/t/cwiczenia/luki"), 1, 0);
    state = applyLive(state, { type: "input", field: "a", value: "b" }, 2, 1);
    expect(applyLive(state, snapshot("/u/t/cwiczenia/luki"), 3, 2).typed).not.toBeNull();
    expect(applyLive(state, snapshot("/u/t"), 4, 3).typed).toBeNull();
  });

  it("dates a replayed snapshot by its age, not by when it arrived", () => {
    const state = applyLive(initialLiveState, { ...snapshot("/u/t"), ageMs: 5_000 }, 1, 10_000);
    expect(state.snapshotAt).toBe(5_000);
    expect(state.snapshot).not.toHaveProperty("ageMs");
  });
});

describe("snapshotAgeLabel", () => {
  it("stays quiet while the picture is fresh", () => {
    expect(snapshotAgeLabel(null, 10_000, 2_000)).toBeNull();
    expect(snapshotAgeLabel(9_000, 10_000, 2_000)).toBeNull();
  });

  it("counts seconds, then minutes", () => {
    expect(snapshotAgeLabel(7_000, 10_000, 2_000)).toBe("sprzed 3 s");
    expect(snapshotAgeLabel(0, 150_000, 2_000)).toBe("sprzed 2 min");
  });
});
