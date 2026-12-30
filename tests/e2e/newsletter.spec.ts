import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { loginAsTeacher } from "./helpers";

// A week far in the future, so the test never touches a real issue.
const WEEK = "2099-01-05";
const block = (en: string) => ({
  words: [
    { en, pl: "pierwsze", example: `${en} example.` },
    { en: `${en}-two`, pl: "drugie", example: "Two." },
    { en: `${en}-three`, pl: "trzecie", example: "Three." },
  ],
  quiz: { question: `Co znaczy „${en}”?`, options: ["drugie", "pierwsze", "trzecie"], answerIndex: 1 },
});
const content = { mistake: { key: "e2e", wrong: "I'm agree.", right: "I agree.", paragraphs: ["Mówisz **I agree**."] }, levels: { A2: block("cheese"), B1: block("aisle") } };

test("the teacher edits a draft, previews it per level and approves it", async ({ page }) => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query("delete from newsletter_issues where week = $1", [WEEK]);
  const { rows } = await pool.query<{ id: string }>(
    "insert into newsletter_issues (week, subject, preheader, content, scheduled_for) values ($1, 'E2E temat', 'E2E zajawka', $2, '2099-01-11T17:00:00Z') returning id",
    [WEEK, JSON.stringify(content)],
  );

  await loginAsTeacher(page);
  await page.goto("/teacher/newsletter");
  await page.getByRole("link", { name: /E2E temat/ }).click();

  await page.getByLabel("Temat maila").fill("„I'm agree” brzmi logicznie");
  await page.getByLabel(/^Tekst/).fill("Pierwszy akapit z **I agree**.\n\nDrugi akapit.");
  await page.getByRole("button", { name: "Zapisz" }).click();
  await expect(page.getByRole("status")).toHaveText("Zapisane.");

  // The preview is the real mail: the level switch changes the word block.
  const preview = page.frameLocator('iframe[title="Podgląd maila"]');
  await expect(preview.getByText("Drugi akapit.")).toBeVisible();
  await page.getByRole("link", { name: "B1", exact: true }).click();
  await expect(preview.getByText("3 słówka na poziom B1")).toBeVisible();
  await expect(preview.getByText("aisle", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Zatwierdź" }).click();
  await expect(page.getByRole("button", { name: /Wyślij teraz do \d+/ })).toBeVisible();
  await expect(page.getByText("Tekst można zmieniać tylko w szkicu.")).toBeVisible();

  const saved = await pool.query<{ status: string; subject: string; paragraphs: string[] }>(
    "select status, subject, content->'mistake'->'paragraphs' as paragraphs from newsletter_issues where id = $1",
    [rows[0].id],
  );
  await pool.query("delete from newsletter_issues where id = $1", [rows[0].id]);
  await pool.end();
  expect(saved.rows[0]).toEqual({ status: "approved", subject: "„I'm agree” brzmi logicznie", paragraphs: ["Pierwszy akapit z **I agree**.", "Drugi akapit."] });
});
