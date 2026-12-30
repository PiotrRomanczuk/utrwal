import { describe, expect, it } from "vitest";
import { gameStatus } from "./picker-status";

const now = new Date("2026-10-28T16:00:00");
const round = (game: "luki" | "fiszki", score: number, total: number, occurredAt: string) => ({ game, score, total, rounds: 1, occurredAt: new Date(occurredAt) });

describe("gameStatus", () => {
  it("is todo when the game was never played in this scope", () => {
    expect(gameStatus("quiz", [round("luki", 3, 10, "2026-10-28T15:00:00")], [])).toEqual({ state: "todo", label: "Nie zaczęte", homework: null });
  });

  it("shows the last score and when, started while mistakes remain", () => {
    expect(gameStatus("luki", [round("luki", 3, 10, "2026-10-28T15:00:00")], [], now)).toMatchObject({ state: "started", label: "3/10 · dziś" });
    expect(gameStatus("luki", [round("luki", 7, 10, "2026-10-27T20:00:00")], [], now).label).toBe("7/10 · wczoraj");
    expect(gameStatus("luki", [round("luki", 7, 10, "2026-10-24T20:00:00")], [], now).label).toBe("7/10 · 4 dni temu");
  });

  it("is done after a clean round", () => {
    expect(gameStatus("fiszki", [round("fiszki", 10, 10, "2026-10-28T15:00:00")], [], now).state).toBe("done");
  });

  it("marks homework that points at the game", () => {
    const homework = [{ game: "luki" as const, isDone: false }, { game: "fiszki" as const, isDone: true }];
    expect(gameStatus("luki", [], homework).homework).toBe("open");
    expect(gameStatus("fiszki", [], homework).homework).toBe("done");
    expect(gameStatus("quiz", [], homework).homework).toBeNull();
  });
});
