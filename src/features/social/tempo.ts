/** Default stretch of the reel templates (video/src/motion.ts DEFAULT_TEMPO): a 0.75 s step. */
export const DEFAULT_TEMPO = 1.5;

/** Readable window (2026-10-26: 1.0 was too fast to read, 2.0 too long). */
export const TEMPO_MIN = 1.2;
export const TEMPO_MAX = 1.9;

export type TempoFit = { tempo: number; beatsPerStep: number; isReadable: boolean };

/**
 * The template grid (0.5 s spec steps) stretched so every step lasts a whole number of beats of the sound:
 * step = k × 60 / bpm, tempo = step / 0.5. Picks the k whose tempo is readable and closest to the default;
 * when none is (about 105–120 BPM), the one nearest the window, flagged as not readable.
 */
export function tempoForBpm(bpm: number | null | undefined): TempoFit {
  if (!bpm || bpm < 40 || bpm > 240) return { tempo: DEFAULT_TEMPO, beatsPerStep: 0, isReadable: true };
  const candidates = [1, 2, 3, 4].map((beatsPerStep) => ({ beatsPerStep, tempo: Math.round(((120 * beatsPerStep) / bpm) * 1000) / 1000 }));
  const readable = candidates.filter(({ tempo }) => tempo >= TEMPO_MIN && tempo <= TEMPO_MAX);
  if (readable.length) {
    const best = readable.reduce((a, b) => (Math.abs(b.tempo - DEFAULT_TEMPO) < Math.abs(a.tempo - DEFAULT_TEMPO) ? b : a));
    return { ...best, isReadable: true };
  }
  const distance = (tempo: number) => (tempo < TEMPO_MIN ? TEMPO_MIN - tempo : tempo - TEMPO_MAX);
  const nearest = candidates.reduce((a, b) => (distance(b.tempo) < distance(a.tempo) ? b : a));
  return { ...nearest, isReadable: false };
}
