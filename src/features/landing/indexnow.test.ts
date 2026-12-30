import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { indexNowBody, INDEXNOW_KEY, parseSitemap, recentUrls } from "../../../scripts/indexnow.mjs";

const SITE = "https://angielskizpiotrem.online";
const xml = `<urlset>
<url><loc>${SITE}</loc><lastmod>2026-10-15</lastmod></url>
<url><loc>${SITE}/test-poziomu</loc><lastmod>2026-10-30</lastmod></url>
<url><loc>${SITE}/bez-daty</loc></url>
</urlset>`;

describe("IndexNow", () => {
  it("reads every url with its lastmod", () => {
    expect(parseSitemap(xml)).toEqual([
      { url: SITE, lastmod: "2026-10-15" },
      { url: `${SITE}/test-poziomu`, lastmod: "2026-10-30" },
      { url: `${SITE}/bez-daty`, lastmod: null },
    ]);
  });

  it("submits only recent pages and skips pages without a date", () => {
    expect(recentUrls(parseSitemap(xml), new Date("2026-10-31T12:00:00Z"))).toEqual([`${SITE}/test-poziomu`]);
    expect(recentUrls(parseSitemap(xml), new Date("2026-12-01T00:00:00Z"))).toEqual([]);
  });

  it("points at a key file that exists and holds the key", () => {
    expect(indexNowBody([SITE]).keyLocation).toBe(`${SITE}/${INDEXNOW_KEY}.txt`);
    const file = `public/${INDEXNOW_KEY}.txt`;
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, "utf8")).toBe(INDEXNOW_KEY);
  });
});
