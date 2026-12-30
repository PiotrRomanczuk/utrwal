import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { loginAsTeacher, gosiaLink } from "./helpers";

const MARKER = `E2E zgłoszenie ${Date.now()}`;

test.afterAll(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query("delete from bug_reports where description like 'E2E zgłoszenie%'");
  await pool.end();
});

test("a student reports a bug with a screenshot and the teacher sees it", async ({ page }) => {
  await page.goto(await gosiaLink());
  await page.getByRole("button", { name: "Zgłoś błąd" }).click();
  const dialog = page.getByRole("dialog", { name: "Zgłoś błąd" });
  await expect(dialog.getByRole("img", { name: "Zrzut ekranu 1" })).toBeVisible({ timeout: 15_000 });
  await dialog.getByLabel("Co się stało?").fill(MARKER);
  await dialog.getByRole("button", { name: "Wyślij zgłoszenie" }).click();
  await expect(dialog.getByText("Dzięki! Zgłoszenie dotarło do Piotra.")).toBeVisible();

  await loginAsTeacher(page);
  await page.getByRole("link", { name: /Zgłoszenia/ }).click();
  const card = page.locator("article", { hasText: MARKER });
  await expect(card.getByText("Gosia")).toBeVisible();
  await expect(card.getByText("/u/…")).toBeVisible();
  const shot = card.getByRole("img", { name: "Zrzut ekranu 1" });
  await expect.poll(() => shot.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

  await card.getByRole("button", { name: "Załatwione" }).click();
  await expect(page.locator("article", { hasText: MARKER }).getByRole("button", { name: "Otwórz ponownie" })).toBeVisible();
});

test("the public demo account has no report button and the endpoint refuses strangers", async ({ page, request }) => {
  await page.goto("/u/demo");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Zgłoś błąd" })).toHaveCount(0);

  const response = await request.post("/api/bug-reports", { multipart: { description: "spam", pagePath: "/", viewport: "", userAgent: "" } });
  expect(response.status()).toBe(401);
});
