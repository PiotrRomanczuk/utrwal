import type { PostFormat, PostTheme } from "./post-schema";

// Satori cannot read CSS variables, so the Claude Design tokens ("Lesson Notes - system postów
// social", 2026-10-13) are mirrored here as hex. Dark values marked there as new live only here.
export const SLIDE_THEMES = {
  light: { paper: "#eef0f3", ink: "#15171c", ink2: "#555b66", line: "#dadde3", accent: "#2a3fd6", onAccent: "#ffffff", hl: "#eef35c", hlInk: "#15171c", ok: "#1b7340", bad: "#b3261e", margin: "#e7a3a3" },
  dark: { paper: "#101217", ink: "#eceef2", ink2: "#a3a9b6", line: "#2a2f3a", accent: "#8c9bff", onAccent: "#101217", hl: "#d8df45", hlInk: "#15171c", ok: "#5fcb8c", bad: "#ff8b80", margin: "#6b3a40" },
} as const satisfies Record<PostTheme, Record<string, string>>;

export type SlideColors = (typeof SLIDE_THEMES)[PostTheme];

/** Canvas and safe areas: feed posts are 4:5, reels 9:16 with the TikTok / Reels UI zones kept empty. */
export const SLIDE_SIZES = {
  feed: { width: 1080, height: 1350, padRight: 64, padBottom: 64 },
  reel: { width: 1080, height: 1920, padRight: 120, padBottom: 384 },
} as const;

export type SlideSize = (typeof SLIDE_SIZES)[keyof typeof SLIDE_SIZES];

export function slideSize(format: PostFormat): SlideSize {
  return format === "reel" ? SLIDE_SIZES.reel : SLIDE_SIZES.feed;
}

export const BRAND = { name: "Angielski z Piotrem" } as const;

/** The badge default depends on whether the site is live: `ctaBadge` in ./site. */
export const CTA_DEFAULTS = {
  text: "Zapisz, wrócisz przed sprawdzianem",
  body: "Obserwuj po więcej błędów, które robi każdy",
} as const;
