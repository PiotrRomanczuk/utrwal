import { LINK_HINT } from "./privacy";
import { HANDLE, SITE_HOSTS } from "./site";

/**
 * Cleanup of the content plan for a start without the website (scripts/social-no-site.ts): the CTA lines
 * that send readers to "link w bio" become a neutral one, and posts built around a site address (a URL in
 * the caption, a cta slide with the address) move behind the end of the plan instead of being rewritten.
 */
export const NEUTRAL_CTA = `Obserwuj ${HANDLE} — codziennie nowy kawałek angielskiego.`;

/** The two "link w bio" variants of the 30-day plan; the quiz one keeps its question. */
const CTA_REWRITES: ReadonlyArray<readonly [RegExp, string]> = [
  [/Sprawdź swój poziom w 3 minuty: link w bio\./g, NEUTRAL_CTA],
  [/Ile byś zdobył w pełnym teście\? Link w bio\.\s*/g, ""],
];

/** The pinned carousel's cta slide asks for the same link; its badge already shows the handle. */
export const SLIDE_CTA = "Obserwuj, codziennie nowy kawałek angielskiego";
const SLIDE_CTA_PATTERN = /^Sprawdź swój poziom w 3 minuty: link w bio\.?$/;

/** A planned post; `local` is Warsaw wall-clock time "YYYY-MM-DDTHH:MM". */
export type PlanPost = { id: string; local: string; caption: string; captionShort: string | null; slides: unknown; production: unknown };
/** `before`/`after` are for the diff (cta texts for slides); `value` is the new column value. */
export type PostEdit = { id: string; local: string; field: "caption" | "captionShort" | "slides"; before: string; after: string; value: unknown };
export type Move = { id: string; from: string; to: string };
export type NoSitePlan = { edits: PostEdit[]; moves: Move[]; leftovers: string[] };

export function rewriteCta(text: string): string {
  return CTA_REWRITES.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
}

function isCtaWithText(slide: unknown): slide is { kind: "cta"; text: string } {
  return typeof slide === "object" && slide !== null && "kind" in slide && slide.kind === "cta" && "text" in slide && typeof slide.text === "string";
}

/** cta slides with the level-test CTA get the neutral headline; other slides come back unchanged. */
export function rewriteSlides(slides: unknown): unknown {
  if (!Array.isArray(slides)) return slides;
  return slides.map((slide: unknown) => (isCtaWithText(slide) && SLIDE_CTA_PATTERN.test(slide.text.trim()) ? { ...slide, text: SLIDE_CTA } : slide));
}

const ctaTexts = (slides: unknown) => (Array.isArray(slides) ? slides.filter(isCtaWithText).map((slide) => slide.text).join("\n") : "");

/** A URL in the caption or the TikTok caption, or the site address anywhere in slides or the reel script. */
export function pointsAtSite(post: PlanPost): boolean {
  const captions = `${post.caption}\n${post.captionShort ?? ""}`;
  const structured = JSON.stringify([post.slides, post.production]);
  return /https?:\/\/|www\./i.test(captions) || SITE_HOSTS.some((host) => captions.includes(host) || structured.includes(host));
}

const DAY_MS = 86_400_000;
const dayNumber = (local: string) => Date.parse(`${local.slice(0, 10)}T00:00:00Z`) / DAY_MS;
const fromDayNumber = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** Last day of the posts that stay: the end of the plan (callers may pass their own `end`). */
export function planEnd(posts: readonly PlanPost[]): string | null {
  const days = posts.filter((post) => !pointsAtSite(post)).map((post) => dayNumber(post.local));
  return days.length ? fromDayNumber(Math.max(...days)) : null;
}

/**
 * Site posts up to `end` (YYYY-MM-DD) move behind it, all by the same number of days: relative order, spacing
 * (a weekly series stays weekly) and time of day are kept. Posts already behind `end` stay, so a rerun moves nothing.
 */
export function planMoves(posts: readonly PlanPost[], end: string): Move[] {
  const lastDay = dayNumber(end);
  const moving = posts.filter((post) => pointsAtSite(post) && dayNumber(post.local) <= lastDay).sort((a, b) => a.local.localeCompare(b.local));
  if (!moving.length) return [];
  const offset = lastDay + 1 - dayNumber(moving[0].local);
  return moving.map((post) => ({ id: post.id, from: post.local, to: `${fromDayNumber(dayNumber(post.local) + offset)}${post.local.slice(10)}` }));
}

function postEdits(post: PlanPost): PostEdit[] {
  const fields = [
    ["caption", post.caption],
    ["captionShort", post.captionShort],
  ] as const;
  const edits: PostEdit[] = fields.flatMap(([field, before]) => {
    if (!before) return [];
    const after = rewriteCta(before);
    return after === before ? [] : [{ id: post.id, local: post.local, field, before, after, value: after }];
  });
  const slides = rewriteSlides(post.slides);
  if (JSON.stringify(slides) !== JSON.stringify(post.slides)) {
    edits.push({ id: post.id, local: post.local, field: "slides", before: ctaTexts(post.slides), after: ctaTexts(slides), value: slides });
  }
  return edits;
}

/** Everything the cleanup would change; `leftovers` = posts that stay but still ask for a link (edit by hand). */
export function planNoSite(posts: readonly PlanPost[], end = planEnd(posts)): NoSitePlan {
  const moves = end ? planMoves(posts, end) : [];
  const staying = posts.filter((post) => !pointsAtSite(post));
  const edits = staying.flatMap(postEdits);
  const stillAsks = (post: PlanPost) => LINK_HINT.test(`${rewriteCta(`${post.caption}\n${post.captionShort ?? ""}`)}\n${JSON.stringify([rewriteSlides(post.slides), post.production ?? null])}`);
  const leftovers = staying.filter(stillAsks).map((post) => post.id);
  return { edits, moves, leftovers };
}

/** Lines that differ, for the dry-run diff. */
export function changedLines(before: string, after: string): { removed: string[]; added: string[] } {
  const was = before.split("\n");
  const now = after.split("\n");
  return { removed: was.filter((line) => !now.includes(line)), added: now.filter((line) => !was.includes(line)) };
}
