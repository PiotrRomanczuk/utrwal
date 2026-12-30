// CI guard after `next build`: the pages that carry the per-request CSP nonce must stay dynamic.
// A statically prerendered page has a fixed HTML, so its analytics <script> would lose the nonce
// without any error. Reads .next/prerender-manifest.json and fails when `routes` holds anything but the few
// non-HTML or error routes below, so a new static page (e.g. /cennik) cannot slip through.
import { readFileSync } from "node:fs";

/** Routes that may be prerendered: error pages and files that carry no inline script (every HTML page under src/app/layout.tsx needs the nonce). */
export const ALLOWED_PRERENDERED = ["/_global-error", "/_not-found", "/favicon.ico", "/manifest.webmanifest", "/robots.txt", "/sitemap.xml"];

/** @param {{ routes?: Record<string, unknown> }} manifest @param {string[]} [allowed] @returns {string[]} */
export function prerenderedRoutes(manifest, allowed = ALLOWED_PRERENDERED) {
  return Object.keys(manifest.routes ?? {}).filter((route) => !allowed.includes(route));
}

function main() {
  const path = process.argv[2] ?? ".next/prerender-manifest.json";
  const found = prerenderedRoutes(JSON.parse(readFileSync(path, "utf8")));
  if (found.length > 0) {
    console.error(`[check-dynamic-routes] statically prerendered, so the CSP nonce would be lost: ${found.join(", ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(`[check-dynamic-routes] ok: no HTML page is prerendered (allowed: ${ALLOWED_PRERENDERED.join(", ")})`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
