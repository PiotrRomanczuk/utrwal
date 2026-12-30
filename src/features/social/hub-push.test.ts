import { describe, expect, it } from "vitest";
import type { PostManifest } from "./export-manifest";
import { captionFor, planHubPosts, qualityIssues } from "./hub-push";

const manifest = (o: Partial<PostManifest> = {}): PostManifest => ({
  id: "p1", scheduled_at: "2026-11-02T14:30:00.000Z", scheduled_local: "2026-11-02T15:30", format: "reel",
  platforms: ["tiktok", "instagram", "facebook"], caption: "Tekst.", caption_short: null,
  hashtags: ["#angielski", "#angielskizpiotrem"], hashtags_short: [], files: ["reel.mp4", "cover.png"],
  topic: "D1", series: null, production: "remotion", needs_recording: false, sound: null, ...o,
});

describe("planHubPosts", () => {
  it("reel → one IG reel; TikTok and FB skipped with reasons", () => {
    const plan = planHubPosts(manifest());
    expect(plan.pushes).toEqual([{ externalId: "p1:instagram", platform: "instagram", postType: "REEL", caption: "Tekst.\n\n#angielski #angielskizpiotrem", files: ["reel.mp4"] }]);
    expect(plan.skipped.map((s) => s.platform)).toEqual(["tiktok", "facebook"]);
  });

  it("voice reel waiting for recording → nothing pushed", () => {
    const plan = planHubPosts(manifest({ needs_recording: true, files: ["cover.png"] }));
    expect(plan.pushes).toEqual([]);
    expect(plan.skipped.find((s) => s.platform === "instagram")?.reason).toMatch(/nagrania/);
  });

  it("carousel → IG carousel of all slides (FB skipped); single FB post → Page image without hashtags", () => {
    const car = planHubPosts(manifest({ format: "carousel", platforms: ["instagram", "facebook"], files: ["01.png", "02.png", "03.png"] }));
    expect(car.pushes[0]).toMatchObject({ postType: "CAROUSEL", files: ["01.png", "02.png", "03.png"] });
    const fb = planHubPosts(manifest({ format: "single", platforms: ["facebook"], files: ["01.png"], hashtags: ["#x"] }));
    expect(fb.pushes).toEqual([{ externalId: "p1:facebook", platform: "facebook", postType: "FEED", caption: "Tekst.", files: ["01.png"] }]);
  });

  it("does not repeat hashtags already in the text", () => {
    expect(captionFor(manifest({ caption: "A #angielski" }), "instagram")).toBe("A #angielski\n\n#angielskizpiotrem");
  });
});

describe("qualityIssues", () => {
  const now = new Date("2026-10-29T10:00:00Z");
  const at = new Date("2026-11-02T14:30:00Z");
  const reel = planHubPosts(manifest()).pushes[0];
  const okVideo = { size: { "reel.mp4": { width: 1080, height: 1920 } }, video: { codec: "h264", durationSec: 17, hasAudio: false } };

  it("silent reel needs an IG library sound", () => {
    expect(qualityIssues(reel, at, now, okVideo)).toEqual(["rolka bez dźwięku i bez muzyki z biblioteki IG"]);
    expect(qualityIssues(reel, at, now, okVideo, "1007761362070040")).toEqual([]);
  });

  it("flags links, past time, wrong size and too many hashtags", () => {
    const bad = { ...reel, caption: "Link w bio #a #b #c #d #e #f" };
    const issues = qualityIssues(bad, now, now, { size: { "reel.mp4": { width: 720, height: 1280 } }, video: { codec: "hevc", durationSec: 95, hasAudio: true } });
    expect(issues).toEqual(expect.arrayContaining([
      "termin w przeszłości", "opis odsyła do linku/strony", "więcej niż 5 hashtagów",
      "reel.mp4: 720×1280, oczekiwane 1080×1920", "kodek hevc", "rolka 95 s > 90 s",
    ]));
  });
});
