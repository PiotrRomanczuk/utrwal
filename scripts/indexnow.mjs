// IndexNow: tells Bing (and through it ChatGPT search), Yandex and Seznam about pages whose <lastmod> in the
// sitemap is fresh. ops/uwh/deploy.sh runs it after a deploy; `--all` submits every address.
// The key is not a secret: the protocol needs it public in public/<key>.txt.

export const SITE = "https://angielskizpiotrem.online";
export const INDEXNOW_KEY = "db2713b562d09608d7a35f6ee11d2791";
const ENDPOINT = "https://api.indexnow.org/indexnow";
/** Margin for a deploy a few days after the content change (lastmod is set by hand in seo.ts). */
export const RECENT_DAYS = 3;

/** @param {string} xml @returns {{ url: string, lastmod: string | null }[]} */
export function parseSitemap(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].flatMap(([, block]) => {
    const url = block.match(/<loc>\s*([^<\s]+)\s*<\/loc>/)?.[1];
    if (!url) return [];
    return [{ url, lastmod: block.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/)?.[1] ?? null }];
  });
}

/**
 * Addresses with a lastmod at most `days` days before `now`. No lastmod = skipped: we cannot know it changed.
 * @param {{ url: string, lastmod: string | null }[]} entries @param {Date} now @param {number} days
 */
export function recentUrls(entries, now, days = RECENT_DAYS) {
  const since = now.getTime() - days * 24 * 60 * 60 * 1000;
  return entries.filter((entry) => entry.lastmod && Date.parse(entry.lastmod) >= since).map((entry) => entry.url);
}

/** @param {string[]} urlList */
export function indexNowBody(urlList) {
  return { host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`, urlList };
}

async function main() {
  const isAll = process.argv.includes("--all");
  const response = await fetch(`${SITE}/sitemap.xml`);
  if (!response.ok) throw new Error(`sitemap: HTTP ${response.status}`);
  const entries = parseSitemap(await response.text());
  const urls = isAll ? entries.map((entry) => entry.url) : recentUrls(entries, new Date());
  if (urls.length === 0) {
    console.log(`[indexnow] nothing changed in the last ${RECENT_DAYS} days (${entries.length} addresses in the sitemap)`);
    return;
  }
  const result = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(indexNowBody(urls)),
  });
  // 200 = accepted, 202 = accepted while the key is being verified; anything else is an error (403 = bad key).
  console.log(`[indexnow] HTTP ${result.status}, submitted ${urls.length}:\n${urls.join("\n")}`);
  if (result.status !== 200 && result.status !== 202) process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
