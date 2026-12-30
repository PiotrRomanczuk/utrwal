import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const FILES = [
  "src/features/home/offer.tsx",
  "src/features/landing/offer.tsx",
  "src/features/landing/sections.tsx",
  "src/features/landing/hero.tsx",
  "src/features/landing/content.ts",
  "src/features/landing/footer.tsx",
  "src/app/czasowniki-nieregularne/page.tsx",
];

// Promises the product does not keep yet (weekly parent report waits for LN-5, no pronunciation, no download).
const FORBIDDEN = [/Co\s+tydzień dostajesz/, /z wymową/, /Do ściągnięcia/, /uczniów klasy/, /uczniów \{site\.grades\}/, /pytamy/];

describe("landing copy promises only what the product does", () => {
  const sources = FILES.map((file) => [file, readFileSync(file, "utf8")] as const);

  it.each(FORBIDDEN.map((re) => [String(re), re] as const))("no %s", (_name, re) => {
    for (const [file, text] of sources) expect(text, file).not.toMatch(re);
  });

  it("verbs CTA goes to /lekcje without an anchor", () => {
    const page = readFileSync("src/app/czasowniki-nieregularne/page.tsx", "utf8");
    expect(page).toContain("href={LESSONS_HREF}");
    expect(page).not.toContain("SIGNUP_HREF");
  });
});
