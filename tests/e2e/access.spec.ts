import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { gosiaLink } from "./helpers";

test("an unknown student link shows a friendly dead-link page", async ({ page }) => {
  const response = await page.goto("/u/not-a-real-token");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Ten link już nie działa")).toBeVisible();
});

test("a wrong page under a live student link is not reported as a dead link", async ({ page }) => {
  const response = await page.goto(`${await gosiaLink()}/nie-ma-takiej-strony`);
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Nie ma takiej strony")).toBeVisible();
  await expect(page.getByText("Ten link już nie działa")).toHaveCount(0);
  await page.getByRole("link", { name: "Wróć na stronę główną" }).click();
  await expect(page.getByRole("heading", { name: /Cześć, Gosia/ })).toBeVisible();
});

test("teacher pages redirect to login without a session", async ({ page }) => {
  await page.goto("/teacher");
  await expect(page).toHaveURL(/\/teacher\/login$/);
});

test("a wrong teacher password is rejected", async ({ page }) => {
  await page.goto("/teacher/login");
  await page.getByLabel("Hasło").fill("definitely-wrong");
  await page.getByRole("button", { name: "Zaloguj" }).click();
  await expect(page.getByText("Hasło się nie zgadza. Spróbuj jeszcze raz.")).toBeVisible();
});

test("a forged session cookie gets a redirect without any panel data", async ({ request }) => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const email = `e2e-leak-${randomBytes(4).toString("hex")}@example.com`;
  await pool.query("insert into subscribers (email, source) values ($1, 'e2e')", [email]);
  const { rows } = await pool.query<{ id: string; access_token: string }>("select id, access_token from students where first_name = 'Gosia'");
  const gosia = rows[0];

  try {
    for (const [path, secret] of [
      ["/teacher/lista-mailowa", email],
      ["/teacher", "Gosia"],
      [`/teacher/students/${gosia.id}`, gosia.access_token],
    ]) {
      const response = await request.get(path, { headers: { cookie: "ln_session=x" }, maxRedirects: 0 });
      expect(response.status(), path).toBe(307);
      expect(response.headers().location, path).toMatch(/\/teacher\/login$/);
      expect(await response.text(), path).not.toContain(secret);
    }
  } finally {
    await pool.query("delete from subscribers where email = $1", [email]);
    await pool.end();
  }
});
