import { Easing, getInputProps, interpolate } from "remotion";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** Default stretch (chosen 2026-10-26 between 1 and 2): text stays long enough to read and understand. */
export const DEFAULT_TEMPO = 1.5;

/**
 * Slows every moment and duration in the templates (written on the 0.5 s grid of the 2026-10-13 spec).
 * A render may pass `tempo` in its input props to put the grid on the beat of the chosen sound
 * (scripts/tempo.ts `tempoForBpm`); 1.5 = a 0.75 s step, one beat at 80 BPM or two at 160 BPM.
 */
export const TEMPO = Number(getInputProps().tempo) || DEFAULT_TEMPO;

/** Spec seconds (0.5 s beat grid) → frames, stretched by TEMPO. */
export const at = (seconds: number) => Math.round(seconds * TEMPO * FPS);

/** 0 → 1 between two moments in spec seconds; ease-out 200 ms × TEMPO by default, no bounce (reels spec 2026-10-13). */
export function progress(frame: number, startSeconds: number, durationSeconds = 0.2): number {
  return interpolate(frame, [at(startSeconds), at(startSeconds + durationSeconds)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
}

export type Theme = "light" | "dark";
