import { expect, test } from "@playwright/test";
import { loginAsTeacher } from "./helpers";

const FRAME_BLOCK = /frame-ancestors 'none'/;
const TRACKER_HOSTS = /googletagmanager\.com|google-analytics\.com|clarity\.ms|cloudflareinsights\.com/;

test("pages send anti-framing headers and a report-only CSP", async ({ request }) => {
  for (const path of ["/", "/lekcje", "/u/demo", "/teacher/login"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["content-security-policy"], path).toMatch(FRAME_BLOCK);
    // The enforced header must stay frame-ancestors only: anything more would block the page.
    expect(headers["content-security-policy"], path).not.toContain("script-src");
    const reportOnly = headers["content-security-policy-report-only"];
    expect(reportOnly, path).toMatch(/default-src 'self'/);
    expect(reportOnly, path).toMatch(/script-src [^;]*'nonce-[A-Za-z0-9+/=]+'/);
    expect(reportOnly, path).toMatch(FRAME_BLOCK);
    expect(headers["x-content-type-options"], path).toBe("nosniff");
  }
});

test("a teacher panel page cannot be framed either", async ({ page }) => {
  await loginAsTeacher(page);
  const response = await page.goto("/teacher");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  expect(response?.headers()["content-security-policy"]).toMatch(FRAME_BLOCK);
});

test("every inline script of a public page carries the nonce of the response", async ({ request }) => {
  const response = await request.get("/");
  const nonce = /'nonce-([^']+)'/.exec(response.headers()["content-security-policy-report-only"] ?? "")?.[1];
  expect(nonce).toBeTruthy();
  const html = await response.text();
  const inline = html.match(/<script(?![^>]*\b(?:src=|type="application\/ld\+json"))[^>]*>/g) ?? [];
  expect(inline.length).toBeGreaterThan(0);
  for (const tag of inline) expect(tag).toContain(`nonce="${nonce}"`);
});

test("the landing page with GA4, Clarity and the beacon raises no CSP violation", async ({ page }) => {
  // Consent is stored as denied by default; this test is the one that accepts it.
  await page.context().clearCookies();
  await page.addInitScript(() => localStorage.removeItem("cookie-consent"));
  await page.route(TRACKER_HOSTS, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));

  const consoleReports: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Report Only/i.test(message.text())) consoleReports.push(message.text());
  });
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { cspViolations: seen });
    document.addEventListener("securitypolicyviolation", (event) => seen.push(`${event.violatedDirective} ${event.blockedURI}`));
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Akceptuję" }).click();
  await expect(page.locator('script[src*="clarity.ms"]')).toHaveCount(1);
  await page.waitForLoadState("networkidle");

  const violations = await page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);
  expect(violations).toEqual([]);
  expect(consoleReports).toEqual([]);
});
