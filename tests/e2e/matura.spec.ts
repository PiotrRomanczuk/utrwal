import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { E2E_PREFIX, removeE2eStudents } from "./helpers";

const TOKEN = "e2e-matura-token";

async function query<T extends object>(sql: string, params: unknown[] = []): Promise<T[]> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query<T>(sql, params);
  await pool.end();
  return rows;
}

test.beforeAll(async () => {
  execSync("npx tsx scripts/seed-matura.ts", { stdio: "ignore", env: { ...process.env, CONTENT_DIR: "examples" } });
  await removeE2eStudents();
  await query(
    "insert into students (first_name, access_token, exam_date, has_dyslexia, track) values ($1, $2, '2027-05-07', true, 'matura-r')",
    [`${E2E_PREFIX} Maturzystka`, TOKEN],
  );
});

test.afterAll(removeE2eStudents);

test("a dyslexic student practises a transformation: a typo passes as ✓ ort., a grammar slip does not", async ({ page }) => {
  await page.goto(`/u/${TOKEN}`);
  await page.getByRole("link", { name: /Książka maturalna/ }).click();
  await expect(page.getByText("do matury")).toBeVisible();

  await page.goto(`/u/${TOKEN}/matura/G2/cwicz?format=transform`);
  await expect(page.getByText("RATHER")).toBeVisible();
  await page.getByLabel("Twoja odpowiedź").fill("rahter you called");
  await expect(page.getByText("3/5 słów")).toBeVisible();
  await page.getByRole("button", { name: "Sprawdź" }).click();
  await expect(page.getByText("Dobrze – ✓ ort.")).toBeVisible();
  await expect(page.getByText("To zadanie rozwiązało 30% zdających w 2020.")).toBeVisible();

  await page.goto(`/u/${TOKEN}/matura/G1/cwicz`);
  await page.getByLabel("Twoja odpowiedź").fill("must had dropped");
  await page.getByRole("button", { name: "Sprawdź" }).click();
  await expect(page.getByText("Źle.")).toBeVisible();
  await expect(page.getByText("Po must stoi have, nigdy had.", { exact: false })).toBeVisible();

  // Answers are saved fire-and-forget, so the second row can land just after the verdict shows.
  await expect
    .poll(async () => {
      const rows = await query<{ verdict: string }>(
        "select a.verdict from matura_attempts a join students s on s.id = a.student_id where s.access_token = $1 order by a.created_at",
        [TOKEN],
      );
      return rows.map((row) => row.verdict);
    })
    .toEqual(["spelling", "bad"]);
});

test("a timed sheet is checked only at the end and compared with Poland", async ({ page }) => {
  await page.goto(`/u/${TOKEN}/matura/arkusz/2020-01/9`);
  const inputs = page.getByLabel("Twoja odpowiedź");
  await inputs.nth(0).fill("was being cleaned");
  await inputs.nth(1).fill("rather you to call");
  await inputs.nth(2).fill("accused Mark of breaking");
  await inputs.nth(3).fill("must've dropped");
  await expect(page.getByText("Źle.")).toHaveCount(0);
  await page.getByRole("button", { name: "Sprawdź arkusz" }).click();
  await expect(page.getByText("3/4")).toBeVisible();
  await expect(page.getByText(/Średnia krajowa za te zadania: 45%/)).toBeVisible();
});
