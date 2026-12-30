/**
 * Upload package → social-hub (CORE-6): which hub posts a planned post becomes
 * and what must be true before it is sent. Pure (the script does IO).
 *
 * What the hub can publish today: Instagram carousel / feed image / reel and a
 * Facebook Page image post. TikTok, Facebook reels and Facebook carousels are
 * skipped with a reason (posted by hand or later).
 */
import type { PostManifest } from "./export-manifest";

export type HubPlatform = "instagram" | "facebook";
export type HubPostType = "CAROUSEL" | "FEED" | "REEL";

export interface HubPush {
  externalId: string;
  platform: HubPlatform;
  postType: HubPostType;
  caption: string;
  files: string[];
}

export interface PushPlan {
  pushes: HubPush[];
  skipped: { platform: string; reason: string }[];
}

/** IG caption = text + hashtags (unless already in the text); Facebook = text only. */
export function captionFor(m: PostManifest, platform: HubPlatform): string {
  const tags = m.hashtags.filter((t) => !m.caption.includes(t));
  return platform === "instagram" && tags.length ? `${m.caption.trim()}\n\n${tags.join(" ")}` : m.caption.trim();
}

function push(m: PostManifest, platform: HubPlatform, postType: HubPostType, files: string[]): HubPush {
  return { externalId: `${m.id}:${platform}`, platform, postType, caption: captionFor(m, platform), files };
}

export function planHubPosts(m: PostManifest): PushPlan {
  const plan: PushPlan = { pushes: [], skipped: [] };
  const skip = (platform: string, reason: string) => plan.skipped.push({ platform, reason });
  const slides = m.files.filter((f) => f.endsWith(".png") && f !== "cover.png");

  for (const platform of m.platforms) {
    if (platform === "tiktok") { skip(platform, "hub nie publikuje na TikTok"); continue; }
    if (m.format === "reel") {
      if (platform === "facebook") { skip(platform, "hub nie publikuje rolek na FB"); continue; }
      if (m.needs_recording || !m.files.includes("reel.mp4")) { skip(platform, "rolka z lektorem — do nagrania"); continue; }
      plan.pushes.push(push(m, "instagram", "REEL", ["reel.mp4"]));
    } else if (m.format === "carousel") {
      if (platform === "facebook") { skip(platform, "hub nie publikuje karuzel na FB"); continue; }
      plan.pushes.push(push(m, "instagram", "CAROUSEL", slides));
    } else {
      plan.pushes.push(push(m, platform as HubPlatform, "FEED", slides.slice(0, 1)));
    }
  }
  return plan;
}

export interface MediaFacts {
  /** width × height per file (PNG and MP4). */
  size: Record<string, { width: number; height: number }>;
  video?: { codec: string; durationSec: number; hasAudio: boolean };
}

const LINK = /(https?:\/\/|www\.|link w bio|link w opisie)/i;

/** Problems that block sending (empty list = OK). `audioId` = the IG library sound chosen for a reel. */
export function qualityIssues(p: HubPush, scheduledAt: Date, now: Date, facts: MediaFacts, audioId?: string): string[] {
  const issues: string[] = [];
  if (scheduledAt <= now) issues.push("termin w przeszłości");
  if (p.caption.length > 2200) issues.push(`opis ${p.caption.length} > 2200 znaków`);
  if (LINK.test(p.caption)) issues.push("opis odsyła do linku/strony");
  if ((p.caption.match(/#\w/g) ?? []).length > 5) issues.push("więcej niż 5 hashtagów");
  if (p.postType === "CAROUSEL" && (p.files.length < 2 || p.files.length > 10)) issues.push(`karuzela ma ${p.files.length} slajdów (2–10)`);
  for (const f of p.files) {
    const s = facts.size[f];
    if (!s) { issues.push(`brak pliku ${f}`); continue; }
    const want = p.postType === "REEL" ? [1080, 1920] : [1080, 1350];
    if (s.width !== want[0] || s.height !== want[1]) issues.push(`${f}: ${s.width}×${s.height}, oczekiwane ${want.join("×")}`);
  }
  if (p.postType === "REEL") {
    const v = facts.video;
    if (!v) issues.push("brak danych wideo");
    else {
      if (v.codec !== "h264") issues.push(`kodek ${v.codec}`);
      if (v.durationSec > 90) issues.push(`rolka ${Math.round(v.durationSec)} s > 90 s`);
      if (!v.hasAudio && !audioId) issues.push("rolka bez dźwięku i bez muzyki z biblioteki IG");
    }
  }
  return issues;
}
