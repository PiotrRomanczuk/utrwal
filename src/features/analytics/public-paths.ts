import { PUBLIC_PAGES } from "@/features/landing/seo";

const PATHS = new Set<string>(Object.values(PUBLIC_PAGES).map((page) => page.path));

/**
 * The only addresses that may carry GA4, Clarity or the beacon. An allowlist on purpose: a new page, a student
 * link or a 404 stays untracked until someone adds it to PUBLIC_PAGES.
 */
export function isPublicPath(pathname: string): boolean {
  return PATHS.has(pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname);
}
