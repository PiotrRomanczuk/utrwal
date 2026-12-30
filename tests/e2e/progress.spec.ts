import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

test.afterAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

test("the practice page charts the last two weeks once there are answers", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia");
  await expect(page.getByRole("list", { name: "Gry" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Twoje postępy" })).toHaveCount(0);

  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  // 3 of 4 right on each of the last three days, and one answer too old to count.
  await db.query(`insert into attempts (student_id, item_id, game, is_correct, created_at)
    select i.student_id, i.id, 'quiz', n % 4 <> 0, now() - make_interval(days => d)
    from (select student_id, id from items where student_id = (select id from students where access_token = 'demo') limit 1) i,
         generate_series(1, 4) n, unnest(array[0, 1, 2]) d
    union all
    select student_id, id, 'quiz', false, now() - interval '20 days'
    from (select student_id, id from items where student_id = (select id from students where access_token = 'demo') limit 1) old`);
  await db.end();

  await page.reload();
  const card = page.getByRole("region", { name: "Twoje postępy" });
  await expect(card).toContainText("75%");
  await expect(card).toContainText("3 z 7 dni");
  await expect(card.locator("svg.recharts-surface")).toBeVisible();
  // Arrow keys pick a day: its own numbers replace the average.
  await card.locator("svg.recharts-surface").focus();
  await page.keyboard.press("ArrowRight");
  await expect(card).not.toContainText("Średnio w dniu ćwiczeń");
  await card.getByRole("button", { name: "2 tygodnie" }).click();
  await expect(card.getByText(/^(nd|pn|wt|śr|cz|pt|so)$/)).toHaveCount(14);
  await card.getByText("Pokaż liczby").click();
  await expect(card.getByRole("row")).toHaveCount(4);
});
