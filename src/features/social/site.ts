/**
 * The one switch for "the site is live". Social media start on 2026-11-02 before the website, so until
 * SHOW_SITE is on (1/true/on/yes in .env.local or the service env) slides, reels and captions name the
 * Instagram/TikTok handle instead of the address and nothing sends readers to a link.
 * The Remotion package mirrors this in video/src/site.ts and gets the same variable from render-plan.
 */
export const SITE_HOST = "angielskizpiotrem.online";
/** The old host still redirects, and queued posts may carry it, so it counts as the site too. */
export const LEGACY_SITE_HOST = "angielski.romanczuk.online";
export const SITE_HOSTS = [SITE_HOST, LEGACY_SITE_HOST];
export const HANDLE = "@angielskizpiotrem";

export function parseShowSite(value: string | undefined): boolean {
  return /^(1|true|on|yes)$/i.test(value?.trim() ?? "");
}

export function isSiteShown(): boolean {
  return parseShowSite(process.env.SHOW_SITE);
}

/** Bottom-left of every slide: the address once the site is live, the handle until then. */
export function footerLabel(showSite = isSiteShown()): string {
  return showSite ? SITE_HOST : HANDLE;
}

/**
 * The accent badge on a cta slide. With the site off a badge that names the site (the default
 * irregular-verbs game, or a hand-written one with the address) becomes the handle.
 */
export function ctaBadge(badge: string | undefined, showSite = isSiteShown()): string {
  if (showSite) return badge ?? `Zagraj w czasowniki nieregularne: ${SITE_HOST}`;
  return badge && !SITE_HOSTS.some((host) => badge.includes(host)) ? badge : HANDLE;
}
