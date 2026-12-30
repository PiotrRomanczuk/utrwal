import type { CefrLevel } from "@/features/levels/levels";

/** Levels the test climbs, three questions each: at most 15 questions, about three minutes. */
export const PLACEMENT_LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const satisfies readonly CefrLevel[];
export type PlacementLevel = (typeof PLACEMENT_LEVELS)[number];

export function nextLevel(lvl: PlacementLevel): PlacementLevel | null {
  return PLACEMENT_LEVELS[PLACEMENT_LEVELS.indexOf(lvl) + 1] ?? null;
}

export function isPlacementLevel(value: string): value is PlacementLevel {
  return (PLACEMENT_LEVELS as readonly string[]).includes(value);
}
