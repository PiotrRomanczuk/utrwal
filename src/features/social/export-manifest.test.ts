import { describe, expect, it } from "vitest";
import { buildManifest, type ExportRow, exportRow, expectedFiles, folderOf } from "./export-manifest";
import { postFolder, slug } from "./export-paths";

const row = (extra: Partial<ExportRow> = {}): ExportRow =>
  exportRow.parse({
    id: "1d7e1931-1206-4016-8657-3b83aaa3b7a4",
    topic: "D1 Quiz: ile kosztuje?",
    format: "reel",
    theme: "light",
    slides: [{ kind: "cover", title: "Ile kosztuje?" }],
    caption: "A, B czy C? 👇",
    caption_short: null,
    hashtags: ["#angielski"],
    hashtags_short: [],
    platforms: ["tiktok", "instagram", "facebook"],
    series: "quiz",
    production: { kind: "remotion", template: "Quiz", props: {} },
    sound_name: null,
    sound_bpm: null,
    scheduled_at: new Date("2026-11-02T20:00:00Z"),
    ...extra,
  });

describe("upload package paths", () => {
  it("names a folder by Warsaw time, format and topic", () => {
    expect(postFolder("2026-11-02T21:00", "reel", "D1 Quiz: ile kosztuje?")).toBe("2026-11-02-2100-reel-d1-quiz-ile-kosztuje");
    expect(slug("Żółć — łódź")).toBe("zolc-lodz");
    expect(folderOf(row())).toBe("2026-11-02-2100-reel-d1-quiz-ile-kosztuje");
  });

  it("expects ordered PNGs for feed posts, video + cover for Remotion reels, cover only for voice reels", () => {
    const slides = [{ kind: "cover" as const, title: "a" }, { kind: "cta" as const }];
    expect(expectedFiles(row({ format: "carousel", production: null, slides }))).toEqual(["01.png", "02.png"]);
    expect(expectedFiles(row())).toEqual(["reel.mp4", "cover.png"]);
    expect(expectedFiles(row({ production: { kind: "voice", shot: "zeszyt", voiceover: "tekst", seconds: 30 } }))).toEqual(["cover.png"]);
  });
});

describe("buildManifest", () => {
  it("lists only files that exist and flags voice reels", () => {
    const manifest = buildManifest(row(), (file) => file === "cover.png");
    expect(manifest).toMatchObject({ scheduled_at: "2026-11-02T20:00:00.000Z", scheduled_local: "2026-11-02T21:00", files: ["cover.png"], production: "remotion", needs_recording: false, sound: { name: null, bpm: null } });
    const voice = buildManifest(row({ production: { kind: "voice", shot: "zeszyt", voiceover: "tekst", seconds: 30 } }), () => true);
    expect(voice.needs_recording).toBe(true);
    expect(buildManifest(row({ format: "single", production: null }), () => true).sound).toBeNull();
  });

  it("rejects a row with broken slides", () => {
    expect(exportRow.safeParse({ ...row(), slides: [{ kind: "nope" }] }).success).toBe(false);
  });
});
