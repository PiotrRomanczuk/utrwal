/**
 * Mirror of src/features/social/site.ts for the reels. SHOW_SITE reaches the bundle through renderMedia's
 * `envVariables` (scripts/render-plan.ts, render-samples.ts); off by default, so reels show the handle.
 */
export const SITE_HOST = "angielskizpiotrem.online";
export const HANDLE = "@angielskizpiotrem";

export function isSiteShown(): boolean {
  return /^(1|true|on|yes)$/i.test(process.env.SHOW_SITE?.trim() ?? "");
}

/** Text of the accent pill at the end of a reel: the address once the site is live, the handle until then. */
export function badgeText(): string {
  return isSiteShown() ? SITE_HOST : HANDLE;
}

/** Passed to selectComposition / renderMedia so the bundle sees the same switch as the Node script. */
export function siteEnv(): Record<string, string> {
  return { SHOW_SITE: process.env.SHOW_SITE ?? "" };
}
