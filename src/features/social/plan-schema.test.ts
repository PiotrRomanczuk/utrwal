import { describe, expect, it } from "vitest";
import { plannedPost } from "./plan-schema";
import { checkPrivacy } from "./privacy";

const reel = {
  format: "reel",
  topic: "I'm agree",
  slides: [{ kind: "cover", title: "„I'm agree” mówi pół Polski" }],
  caption: "„I'm agree” brzmi logicznie.",
  plannedAt: "2026-11-02T15:30",
  platforms: ["tiktok", "instagram", "facebook"],
  series: "wspolne",
  captionShort: "Jak powiesz „nie zgadzam się”?",
};

describe("planned post schema", () => {
  it("accepts a reel with a Remotion or a voice-over production", () => {
    const remotion = { kind: "remotion", template: "WrongRight", props: { wrong: "I'm agree.", right: "I agree." } };
    const voice = { kind: "voice", shot: "Zeszyt z góry.", voiceover: "Poprawione. Do jutra.", seconds: 20 };
    expect(plannedPost.safeParse({ ...reel, production: remotion }).success).toBe(true);
    expect(plannedPost.safeParse({ ...reel, production: voice }).success).toBe(true);
    expect(plannedPost.safeParse({ ...reel, production: { ...remotion, template: "Nope" } }).success).toBe(false);
  });

  it("defaults to Instagram and keeps the post rules", () => {
    const single = { ...reel, format: "single", plannedAt: undefined, platforms: undefined };
    expect(plannedPost.parse(single).platforms).toEqual(["instagram"]);
    expect(plannedPost.safeParse({ ...reel, slides: [{ kind: "cta" }] }).success).toBe(false);
  });

  it("allows a production only on a reel and a plain Warsaw time only", () => {
    const voice = { kind: "voice", shot: "s", voiceover: "v", seconds: 20 };
    expect(plannedPost.safeParse({ ...reel, format: "single", production: voice }).success).toBe(false);
    expect(plannedPost.safeParse({ ...reel, plannedAt: "2.11 15:30" }).success).toBe(false);
  });

  it("runs the privacy check over the TikTok caption and the voice-over", () => {
    const post = plannedPost.parse({ ...reel, production: { kind: "voice", shot: "s", voiceover: "Gosia mówi tak co tydzień.", seconds: 20 } });
    expect(checkPrivacy(post, ["Gosia"]).errors).toHaveLength(1);
    expect(checkPrivacy({ ...post, captionShort: "Ola też.", production: undefined }, ["Ola"]).errors).toHaveLength(1);
  });
});
