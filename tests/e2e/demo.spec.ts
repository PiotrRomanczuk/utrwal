import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";

async function demoWrites(): Promise<number> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query<{ total: string }>(
    `select (select count(*) from attempts a join students s on s.id = a.student_id where s.access_token = 'demo')
          + (select count(*) from tasks t join lessons l on l.id = t.lesson_id join students s on s.id = l.student_id
             where s.access_token = 'demo' and t.done_at is not null) as total`,
  );
  await pool.end();
  return Number(rows[0].total);
}

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

test("a visitor opens the demo from the lessons page and nothing is saved", async ({ page }) => {
  await page.goto("/lekcje");
  await page.getByRole("link", { name: "Otwórz konto pokazowe" }).click();
  await expect(page.getByText("Konto pokazowe.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cześć, Zosia." })).toBeVisible();

  // Ticking homework works on screen but is not stored.
  const task = page.getByRole("checkbox").first();
  // The native checkbox is visually hidden (sr-only) behind its label: click the task text, as a student does.
  await page.locator("li label", { has: task }).first().locator(":scope > span").last().click();
  await expect(task).toBeChecked();

  await page.getByRole("link", { name: "Otwórz lekcję" }).click();
  await expect(page.locator("mark", { hasText: "already" })).toBeVisible();

  // A game round from the landing page link: answer the first gap.
  await page.goto("/");
  await page.getByRole("link", { name: /Luki i poprawianie błędów/ }).click();
  // Rounds are shuffled: the first exercise is either a gap or a sentence to fix.
  await page.getByLabel(/Twoja odpowiedź|Poprawne zdanie/).fill("x");
  await page.getByRole("button", { name: "Sprawdź" }).click();
  await expect(page.getByRole("button", { name: "Dalej" })).toBeVisible();

  // The reading game: the text stays on screen; statements come in the order of the text.
  await page.goto("/");
  await page.getByRole("link", { name: /Czytanie ze zrozumieniem/ }).click();
  await expect(page.getByRole("region", { name: "Tekst" })).toContainText("lived in Gdańsk");
  await expect(page.getByText("Maya has never been to London.")).toBeVisible();
  await page.getByRole("button", { name: /Prawda/ }).click();
  await expect(page.getByText("Jeszcze nie.")).toBeVisible();
  await expect(page.getByText(/Poprawnie: Fałsz/)).toBeVisible();

  // The public irregular-verbs page: the full shared deck and a playable round, nothing stored either.
  await page.goto("/czasowniki-nieregularne");
  await expect(page.locator("tbody tr")).toHaveCount(40);
  await page.getByRole("link", { name: /Sprawdź się/ }).click();
  await expect(page.getByText("Podaj II i III formę")).toBeVisible();

  // The answer is saved fire-and-forget; let that request finish before counting.
  await page.waitForLoadState("networkidle");

  expect(await demoWrites()).toBe(0);
});
