import { expect, test, type Page } from "@playwright/test";

const TRACKER_HOSTS = /googletagmanager\.com|google-analytics\.com|clarity\.ms|cloudflareinsights\.com/;
const SCRIPTS = 'script[src*="googletagmanager"], script[src*="clarity.ms"], script[src*="cloudflareinsights"]';

// These tests are the ones that see the banner, so they start with no stored choice.
test.use({ storageState: { cookies: [], origins: [] } });

/** Answers tracker requests with an empty script and records their addresses. */
async function recordTrackers(page: Page) {
  const seen: string[] = [];
  await page.route(TRACKER_HOSTS, (route) => {
    seen.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "text/javascript", body: "" });
  });
  return seen;
}

async function expectNoTrackers(page: Page) {
  await expect(page.locator(SCRIPTS)).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Zgoda na cookies" })).toHaveCount(0);
  expect(await page.evaluate(() => ({ gtag: typeof window.gtag, clarity: typeof window.clarity }))).toEqual({ gtag: "undefined", clarity: "undefined" });
}

test("nothing that needs consent loads before Akceptuję, and a refusal keeps it that way", async ({ page }) => {
  const seen = await recordTrackers(page);
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "Zgoda na cookies" })).toBeVisible();
  await expect.poll(() => seen.some((url) => url.includes("cloudflareinsights"))).toBe(true);
  expect(seen.filter((url) => !url.includes("cloudflareinsights"))).toEqual([]);

  await page.getByRole("button", { name: "Odrzucam" }).click();
  await page.reload();
  await expect(page.getByRole("dialog", { name: "Zgoda na cookies" })).toHaveCount(0);
  expect(seen.filter((url) => !url.includes("cloudflareinsights"))).toEqual([]);
});

test("after consent on a public page, a link to the demo student drops every tracker", async ({ page }) => {
  const seen = await recordTrackers(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Akceptuję" }).click();
  await expect.poll(() => seen.some((url) => url.includes("googletagmanager"))).toBe(true);
  await expect.poll(() => seen.some((url) => url.includes("clarity.ms"))).toBe(true);

  // A marker on window dies only with a full page load; next/link would keep it.
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  const before = seen.length;
  await page.locator('a[href^="/u/demo/cwiczenia"]').first().click();
  await expect(page).toHaveURL(/\/u\/demo\/cwiczenia/);
  await page.waitForLoadState("load");

  expect(await page.evaluate(() => "sameDocument" in window)).toBe(false);
  await expectNoTrackers(page);
  expect(seen.slice(before)).toEqual([]);
});

test("consent given earlier never reaches student, teacher or secret-link pages", async ({ page }) => {
  const seen = await recordTrackers(page);
  await page.goto("/polityka-prywatnosci");
  await page.getByRole("button", { name: "Akceptuję" }).click();
  // Both consent-gated trackers, not just whichever answers first: a late Clarity request must not land after the reset below.
  await expect.poll(() => seen.some((url) => url.includes("googletagmanager"))).toBe(true);
  await expect.poll(() => seen.some((url) => url.includes("clarity.ms"))).toBe(true);
  await page.waitForLoadState("networkidle");

  seen.length = 0;
  for (const path of ["/u/demo", "/teacher/login", "/potwierdz/nie-ma-takiego", "/wypisz/nie-ma-takiego", "/czasowniki-nieregularne/graj"]) {
    await page.goto(path);
    await expectNoTrackers(page);
  }
  expect(seen).toEqual([]);
});

test("a client-side move from a student page to a public one starts nothing", async ({ page }) => {
  const seen = await recordTrackers(page);
  await page.addInitScript(() => window.localStorage.setItem("cookie-consent", "granted"));
  await page.goto("/u/demo");
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  await page.locator('a[href="/"]').first().click();
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveCount(0);
  await expect(page).toHaveURL(/\/$/);

  expect(await page.evaluate(() => "sameDocument" in window)).toBe(true);
  await expectNoTrackers(page);
  expect(seen).toEqual([]);
});

test("student pages keep their address out of the referrer and stay noindex", async ({ page, request }) => {
  const response = await request.get("/u/demo");
  expect(response.headers()["referrer-policy"]).toBe("no-referrer");
  await page.goto("/u/demo");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/u/demo/manifest.webmanifest");
});
