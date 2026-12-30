import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { latestOutboxMail } from "../../src/lib/email/outbox";
import { loginAsTeacher } from "./helpers";

test("the home page leads to the test; paid lessons moved to /lekcje", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Błędy, które robi każdy Polak");
  await expect(page.getByText("80 zł")).toHaveCount(0);

  // The sample question answers on the spot and points to the real test.
  await page.getByRole("button", { name: "saw" }).click();
  await expect(page.getByRole("status")).toContainText("past simple");
  await page.getByRole("link", { name: /Zacznij test/ }).click();
  await expect(page.getByRole("button", { name: "Zacznij test" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Lekcje indywidualne online" }).click();
  await expect(page.getByRole("heading", { name: "Cennik" })).toBeVisible();
});

test("a home sign-up keeps the campaign, is confirmed from the mail and its unsubscribe link deletes the address", async ({ page }) => {
  const email = `e2e-${randomBytes(4).toString("hex")}@example.com`;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  await page.goto("/?utm_source=e2e-mail&utm_medium=social&utm_campaign=bio");
  const form = page.locator("#sciaga");
  await form.getByLabel("Twój e-mail").fill(email);
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "Zapisz mnie" }).click();
  await expect(page.getByText("Sprawdź skrzynkę.")).toBeVisible();

  const { rows } = await pool.query<{ source: string; level: string | null; utm_source: string; utm_medium: string; utm_campaign: string; unsubscribe_token: string }>(
    "select source, level, utm_source, utm_medium, utm_campaign, unsubscribe_token from subscribers where email = $1",
    [email],
  );
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ source: "home", level: null, utm_source: "e2e-mail", utm_medium: "social", utm_campaign: "bio" });

  // Double opt-in: the mail carries the confirm link and the one-click unsubscribe header; opening the page alone confirms nothing.
  const mail = await latestOutboxMail(process.env.EMAIL_OUTBOX_DIR ?? ".outbox", email);
  expect(mail?.subject).toContain("Potwierdź");
  const confirmUrl = new URL(mail!.text.match(/https?:\/\/\S+\/potwierdz\/\S+/)![0]);
  await page.goto(confirmUrl.pathname);
  expect((await pool.query("select confirmed_at from subscribers where email = $1", [email])).rows[0].confirmed_at).toBeNull();
  await page.getByRole("button", { name: "Potwierdzam" }).click();
  await expect(page.getByText("Gotowe, jesteś na liście.")).toBeVisible();
  expect((await pool.query("select confirmed_at from subscribers where email = $1", [email])).rows[0].confirmed_at).not.toBeNull();

  // The teacher sees the address in the panel.
  await loginAsTeacher(page);
  await page.goto("/teacher/lista-mailowa");
  await expect(page.getByRole("cell", { name: email })).toBeVisible();

  // Opening the link alone changes nothing; the button does.
  await page.goto(`/wypisz/${rows[0].unsubscribe_token}`);
  await expect(page.getByText(/e\*\*\*.@example\.com/)).toBeVisible();
  expect((await pool.query("select 1 from subscribers where email = $1", [email])).rowCount).toBe(1);
  await page.getByRole("button", { name: "Wypisz mnie" }).click();
  await expect(page.getByText("Wypisane.")).toBeVisible();
  expect((await pool.query("select 1 from subscribers where email = $1", [email])).rowCount).toBe(0);
  await pool.end();

  await page.reload();
  await expect(page.getByText("Tego adresu nie ma już na liście")).toBeVisible();
});

test("the CSV export is only for the teacher", async ({ request }) => {
  const response = await request.get("/api/subscribers.csv");
  expect(response.status()).toBe(404);
});
