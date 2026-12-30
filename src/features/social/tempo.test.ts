import { describe, expect, it } from "vitest";
import { DEFAULT_TEMPO, tempoForBpm } from "./tempo";

describe("tempo for a sound's BPM", () => {
  it("puts a template step on whole beats, closest to the default", () => {
    expect(tempoForBpm(80)).toEqual({ tempo: 1.5, beatsPerStep: 1, isReadable: true });
    expect(tempoForBpm(160)).toEqual({ tempo: 1.5, beatsPerStep: 2, isReadable: true });
    expect(tempoForBpm(128)).toEqual({ tempo: 1.875, beatsPerStep: 2, isReadable: true });
    expect(tempoForBpm(90).tempo).toBe(1.333);
  });

  it("flags BPM where no step is readable", () => {
    expect(tempoForBpm(110)).toEqual({ tempo: 1.091, beatsPerStep: 1, isReadable: false });
    expect(tempoForBpm(120).isReadable).toBe(false);
  });

  it("keeps the default without a usable BPM", () => {
    expect(tempoForBpm(null)).toEqual({ tempo: DEFAULT_TEMPO, beatsPerStep: 0, isReadable: true });
    expect(tempoForBpm(500).tempo).toBe(DEFAULT_TEMPO);
  });
});
