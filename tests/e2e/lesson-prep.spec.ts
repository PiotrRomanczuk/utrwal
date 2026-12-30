import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { E2E_PREFIX, loginAsTeacher, removeE2eStudents } from "./helpers";

const NAME = `${E2E_PREFIX} Prep`;
const SHOTS = "docs/manual-tests/shots";
const green = { ok: true, summary: "ok", details: [] };
const REPORT = {
  generatedAt: new Date().toISOString(),
  models: { writer: "e2e-writer", solver: "e2e-solver", reviewer: "e2e-reviewer" },
  attempts: 1,
  checks: { A: { ...green, summary: "0 ostrzeżeń, plan 60 min" }, B: green, C: green, D: green },
};

/** The Warsaw calendar day `days` from now. */
function warsawDay(days: number): string {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" }).format(new Date());
  return new Date(Date.parse(`${today}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

async function query<T extends object>(text: string, values: unknown[] = []): Promise<T[]> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query<T>(text, values);
  await pool.end();
  return rows;
}

const lessonDate = warsawDay(2);
let student: { id: string; access_token: string };

test.beforeAll(async () => {
  await removeE2eStudents();
  // A regular weekday two days ahead: no manual date, no published lesson yet.
  [student] = await query<{ id: string; access_token: string }>(
    "insert into students (first_name, access_token, lesson_weekday, lesson_time) values ($1, $2, extract(dow from $3::date), '18:30') returning id, access_token",
    [NAME, `e2e-prep-${Date.now()}`, lessonDate],
  );
});
test.afterAll(removeE2eStudents);

test("the next lesson two days away with no draft raises a red alarm, a ready one turns green", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await loginAsTeacher(page);
  await expect(page.locator("main").getByRole("link", { name: new RegExp(NAME) })).toContainText("brak gotowej lekcji na");

  await page.goto(`/teacher/students/${student.id}`);
  const strip = page.getByRole("status", { name: "Gotowość lekcji" });
  await expect(strip).toHaveAttribute("data-tone", "alarm");
  await expect(strip).toContainText("Brak lekcji");
  await expect(strip).toContainText("brak szkicu na ten dzień");
  await page.screenshot({ path: `${SHOTS}/prep-01-alarm.png` });

  const [lesson] = await query<{ id: string }>(
    "insert into lessons (student_id, lesson_date, title, plan_md, prep_status, prep_report) values ($1, $2, 'Past Simple w stajni', '1. Rozgrzewka (5 min)', 'ready', $3) returning id",
    [student.id, lessonDate, JSON.stringify(REPORT)],
  );
  await query("insert into exercises (lesson_id, type, prompt, answers) values ($1, 'fix', 'She go home.', '{\"She goes home.\"}')", [lesson.id]);
  await page.reload();
  await expect(strip).toHaveAttribute("data-tone", "ready");
  await expect(strip).toContainText("Gotowa");
  await expect(strip).toContainText("plan · 1 ćwiczenie · 0 słówek · A–D ✓");
  await page.screenshot({ path: `${SHOTS}/prep-02-ready.png` });
  await page.goto("/teacher");
  await expect(page.locator("main").getByRole("link", { name: new RegExp(NAME) })).not.toContainText("brak gotowej lekcji");

  await page.goto(`/teacher/lessons/${lesson.id}`);
  await expect(page.getByLabel("Plan lekcji (Markdown)")).toHaveValue("1. Rozgrzewka (5 min)");
  await expect(page.getByLabel("Raport przygotowania")).toContainText("0 ostrzeżeń, plan 60 min");
  await page.screenshot({ path: `${SHOTS}/prep-03-editor-plan.png` });
});

test("a draft preview needs the teacher session and the student link still hides the draft", async ({ page }) => {
  const [draft] = await query<{ id: string }>(
    "insert into lessons (student_id, lesson_date, title, notes_md) values ($1, $2, 'Szkic do podglądu', '## Notatka szkicu') returning id",
    [student.id, warsawDay(9)],
  );
  await page.goto(`/teacher/lessons/${draft.id}/podglad`);
  await expect(page).toHaveURL(/\/teacher\/login$/);

  // The student layout streams first (loading.tsx), so a page-level notFound() arrives as the not-found screen.
  await page.goto(`/u/${student.access_token}/lekcje/${draft.id}`);
  // The link itself is live, so the student sees "no such page", not the dead-link screen.
  await expect(page.getByText("Nie ma takiej strony")).toBeVisible();
  await expect(page.getByText("Szkic do podglądu")).toHaveCount(0);

  await loginAsTeacher(page);
  await page.goto(`/teacher/lessons/${draft.id}/podglad`);
  await expect(page.getByRole("heading", { name: "Szkic do podglądu" })).toBeVisible();
  await expect(page.getByRole("note")).toContainText("Podgląd szkicu");
  await page.screenshot({ path: `${SHOTS}/prep-04-draft-preview.png` });
});
