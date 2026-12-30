import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { Pool } from "pg";
import { contentFile } from "../../src/lib/content-file";
import { E2E_PREFIX, removeE2eStudents } from "./helpers";

type Question = { level: string; prompt: string; answer: string };
const QUESTIONS: Question[] = JSON.parse(readFileSync(contentFile("placement/questions.json"), "utf8")).items;

test.afterAll(removeE2eStudents);

/** Answers right on the given levels and "Nie wiem" elsewhere, until the result shows. */
async function takeTest(page: Page, rightLevels: string[]) {
  await page.getByRole("button", { name: "Zacznij test" }).click();
  const result = page.getByText("Twój wynik");
  const sentence = page.locator("main p[lang=en].font-display");
  const current = async () => ((await result.isVisible()) ? "result" : ((await sentence.textContent({ timeout: 1000 }).catch(() => null)) ?? "").trim());
  for (let turn = 0; turn <= QUESTIONS.length; turn += 1) {
    await expect.poll(current).not.toBe("");
    const prompt = await current();
    if (prompt === "result") return;
    const question = QUESTIONS.find((entry) => entry.prompt === prompt);
    if (!question) throw new Error(`Unknown question: ${prompt}`);
    if (rightLevels.includes(question.level)) {
      await page.locator("main button").filter({ has: page.getByText(question.answer, { exact: true }) }).click();
    } else {
      await page.getByRole("button", { name: "Nie wiem" }).click();
    }
    await expect.poll(current).not.toBe(prompt);
  }
  throw new Error("The test did not end within 15 questions");
}

test("a new student's test result becomes their grammar and vocabulary level", async ({ page }) => {
  const token = randomBytes(18).toString("base64url");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query<{ id: string }>("insert into students (first_name, access_token) values ($1, $2) returning id", [`${E2E_PREFIX} Test`, token]);

  await page.goto(`/u/${token}`);
  await page.getByRole("link", { name: "Zrób test" }).click();
  await takeTest(page, ["A1", "A2"]);
  await expect(page.getByText("6/9 dobrze")).toBeVisible();
  await expect(page.getByText("Zapisane. Nauczyciel widzi wynik w panelu.")).toBeVisible();

  const levels = await pool.query<{ skill: string; level: string }>("select skill, level from student_levels where student_id = $1 order by skill", [rows[0].id]);
  await pool.end();
  expect(levels.rows).toEqual([
    { skill: "grammar", level: "A2" },
    { skill: "vocabulary", level: "A2" },
  ]);

  await page.getByRole("link", { name: "Wróć na start" }).click();
  await expect(page.getByRole("heading", { name: /Cześć/ })).toBeVisible();
  await expect(page.getByText("Sprawdź swój poziom")).toHaveCount(0);
});

test("the public test asks at most 15 questions and offers the mailing list", async ({ page }) => {
  await page.goto("/test-poziomu");
  await takeTest(page, ["A1", "A2", "B1", "B2", "C1"]);
  await expect(page.getByText("15/15 dobrze")).toBeVisible();
  await expect(page.getByRole("button", { name: "Zapisz mnie" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Wyślij test znajomym" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Lekcje indywidualne", exact: true })).toHaveAttribute("href", "/lekcje");
});

test("an e-mail left under the result joins the list with the test level", async ({ page }) => {
  const email = `e2e-${randomBytes(4).toString("hex")}@example.com`;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await page.goto("/test-poziomu");
  await takeTest(page, ["A1", "A2"]);

  const field = page.getByLabel("Twój e-mail");
  await field.fill(`  ${email.toUpperCase()} `);
  await page.getByRole("button", { name: "Zapisz mnie" }).click();
  await expect(page.getByRole("checkbox")).toBeFocused();

  // The browser accepts "ola@localhost", the server does not: the message shows and nothing typed is lost.
  await field.fill("ola@localhost");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Zapisz mnie" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("adres e-mail");
  await expect(field).toHaveValue("ola@localhost");
  await expect(page.getByRole("checkbox")).toBeChecked();

  await field.fill(`  ${email.toUpperCase()} `);
  await page.getByRole("button", { name: "Zapisz mnie" }).click();
  await expect(page.getByText("Sprawdź skrzynkę.")).toBeVisible();

  const { rows } = await pool.query<{ level: string; source: string }>("select level, source from subscribers where email = $1", [email]);
  await pool.query("delete from subscribers where email = $1", [email]);
  await pool.end();
  expect(rows).toEqual([{ level: "A2", source: "placement" }]);
});
