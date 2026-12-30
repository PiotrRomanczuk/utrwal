import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { loginAsTeacher } from "./helpers";

// Every run uses sources starting with "e2e-"; this also clears what an interrupted run left behind.
test.afterAll(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query("delete from site_stats where utm_source like 'e2e-%'");
  await pool.query("delete from subscribers where email like 'e2e-%@example.com' and utm_source like 'e2e-%'");
  await pool.end();
});

test("a tagged visit, the test and a sign-up land in the anonymous counters and the panel", async ({ page }) => {
  // A source of its own keeps this run's counts apart from everything else in the database.
  const source = `e2e-${randomBytes(3).toString("hex")}`;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  await page.goto(`/test-poziomu?utm_source=${source}&utm_medium=social&utm_campaign=bio`);
  await page.getByRole("button", { name: "Zacznij test" }).click();
  // Three "Nie wiem" fail A1, so the result is the beginner one.
  for (let turn = 0; turn < 3; turn += 1) await page.getByRole("button", { name: "Nie wiem" }).click();
  await expect(page.getByText("Twój wynik")).toBeVisible();

  const email = `${source}@example.com`;
  await page.getByLabel("Twój e-mail").fill(email);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Zapisz mnie" }).click();
  await expect(page.getByRole("status")).toBeVisible();

  const counts = async () =>
    (await pool.query<{ event: string; detail: string; count: number }>("select event, detail, count from site_stats where utm_source = $1 order by event", [source])).rows;
  await expect.poll(counts).toEqual([
    { event: "campaign_visit", detail: "", count: 1 },
    { event: "subscribe", detail: "placement", count: 1 },
    { event: "test_finish", detail: "start", count: 1 },
    { event: "test_start", detail: "", count: 1 },
  ]);
  // Nothing personal is kept next to the numbers.
  const columns = await pool.query<{ column_name: string }>("select column_name from information_schema.columns where table_name = 'site_stats' order by column_name");
  expect(columns.rows.map((row) => row.column_name)).toEqual(["count", "day", "detail", "event", "utm_source"]);

  await loginAsTeacher(page);
  await page.goto("/teacher/statystyki?dni=7");
  await expect(page.getByRole("rowheader", { name: source })).toBeVisible();

  await pool.end();
});
