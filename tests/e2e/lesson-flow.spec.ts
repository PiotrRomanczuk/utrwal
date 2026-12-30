import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { E2E_PREFIX, loginAsTeacher, removeE2eStudents } from "./helpers";

const NAME = `${E2E_PREFIX} Ewa`;
const PRIVATE_NOTE = "Prywatne: tylko dla nauczyciela";

/** Activity events recorded for the E2E student, oldest first, as "name" or "name:props". */
async function eventsOf(firstName: string): Promise<string[]> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query<{ name: string; props: Record<string, unknown> }>(
    "select e.name, e.props from events e join students s on s.id = e.student_id where s.first_name = $1 order by e.occurred_at",
    [firstName],
  );
  await pool.end();
  return rows.map((row) => (row.name === "round_finished" ? `${row.name}:${row.props.score}/${row.props.total}` : row.name));
}

test.beforeAll(removeE2eStudents);
test.afterAll(removeE2eStudents);

test("teacher publishes a lesson, the student practises it, progress shows up", async ({ page }) => {
  await loginAsTeacher(page);

  // Teacher: new student and lesson.
  await page.getByLabel("Imię (bez nazwiska)").fill(NAME);
  await page.getByRole("button", { name: "Dodaj ucznia" }).click();
  await expect(page.getByRole("heading", { name: NAME })).toBeVisible();
  const studentUrl = page.url();
  await page.getByText("Link ucznia").click();
  const link = await page.getByTestId("student-link").innerText();
  await page.getByRole("button", { name: "Nowa lekcja" }).click();

  // Editor: title, note, four words, one gap exercise, homework, private note.
  await page.getByLabel("Tytuł").fill("Jedzenie w kosmosie");
  await page.getByLabel("Notatka (Markdown)").fill("## Co zrobiliśmy\nIdiom ==nail it==.");
  for (const [en, pl] of [["batch", "partia"], ["burst", "pękać"], ["edible", "jadalny"], ["crops", "uprawy"]]) {
    await page.getByRole("button", { name: "Dodaj wiersz" }).click();
    await page.getByLabel(/^EN \d+$/).last().fill(en);
    await page.getByLabel(/^PL \d+$/).last().fill(pl);
  }
  await page.getByRole("button", { name: "+ Luka" }).click();
  await page.getByLabel("Polecenie").fill("If it ___ (rain), I will stay home.");
  await page.getByLabel("Poprawna odpowiedź 1").fill("rains");
  await page.getByRole("button", { name: "Dodaj zadanie" }).click();
  await page.getByRole("textbox", { name: "Zadanie domowe 1" }).fill("Naucz się słówek o jedzeniu");
  await page.getByRole("button", { name: "Dodaj zadanie" }).click();
  await page.getByRole("textbox", { name: "Zadanie domowe 2" }).fill("Zrób rundę luk");
  await page.getByLabel("Gra do zadania 2").selectOption("luki");
  await page.getByLabel("Prywatna notatka").fill(PRIVATE_NOTE);
  await page.getByRole("button", { name: "Opublikuj" }).click();
  await expect(page.getByText("Opublikowana")).toBeVisible();
  await expect(page.getByLabel(/^EN \d+$/)).toHaveCount(4);

  // Student: notes are visible, the private note is not.
  await page.goto(link);
  await expect(page.getByRole("heading", { name: `Cześć, ${NAME}.` })).toBeVisible();
  await expect(page.getByText("Naucz się słówek o jedzeniu")).toBeVisible();
  // A lesson dated today is the first thing on the start page.
  const today = page.getByRole("region", { name: "Dzisiejsza lekcja" });
  await expect(today.getByRole("heading", { name: "Jedzenie w kosmosie" })).toBeVisible();
  await today.getByRole("link", { name: "Wejdź do lekcji" }).click();
  await expect(page.locator("mark", { hasText: "nail it" })).toBeVisible();
  await expect(page.getByText(PRIVATE_NOTE)).toHaveCount(0);

  // Student: the homework task opens the gap game on this lesson.
  const gameTask = page.getByRole("checkbox", { name: "Zrób rundę luk" });
  await expect(gameTask).not.toBeChecked();
  await page.getByRole("link", { name: "Zagraj: Luki i poprawianie błędów" }).click();
  await page.getByLabel("Twoja odpowiedź").fill("Rains");
  await page.getByRole("button", { name: "Sprawdź" }).click();
  await expect(page.getByText("Dobrze.")).toBeVisible();
  await page.getByRole("button", { name: "Dalej" }).click();
  await expect(page.getByText("koniec rundy")).toBeVisible();
  // The round_finished event is a fire-and-forget server action; navigating away mid-request would abort it.
  await page.waitForLoadState("networkidle");

  // The finished round ticked the game task, and only that one.
  await page.goto(link);
  await expect.poll(async () => {
    await page.reload();
    return page.getByRole("checkbox", { name: "Zrób rundę luk" }).isChecked();
  }).toBe(true);
  await expect(page.getByRole("checkbox", { name: "Naucz się słówek o jedzeniu" })).not.toBeChecked();

  // Teacher: the activity is visible on the student page.
  await page.goto(studentUrl);
  await expect(page.getByText(/dziś, \d{2}:\d{2}/)).toBeVisible();
  // Exact match: the activity timeline also mentions the game, inside a longer line.
  await expect(page.getByText("Luki i poprawianie błędów", { exact: true })).toBeVisible();
  // The weekly parent report counts that answer and lists the open homework.
  const report = page.getByLabel("Treść raportu");
  await expect(report).toHaveValue(/1 dzień, 1 odpowiedź, 100% poprawnych/);
  await expect(report).toHaveValue(/- \[ \] Naucz się słówek o jedzeniu/);
  await expect(report).toHaveValue(/- \[x\] Zrób rundę luk/);

  // Activity: publishing, the visit, the opened lesson and the finished round are all recorded.
  await expect
    .poll(() => eventsOf(NAME))
    .toEqual(expect.arrayContaining(["lesson_published", "session_start", "lesson_opened", "game_started", "round_finished:1/1"]));
});

test("regenerating the link kills the old one", async ({ page }) => {
  await loginAsTeacher(page);
  await page.getByLabel("Imię (bez nazwiska)").fill(`${E2E_PREFIX} Kuba`);
  await page.getByRole("button", { name: "Dodaj ucznia" }).click();
  await page.getByText("Link ucznia").click();
  const oldLink = await page.getByTestId("student-link").innerText();
  await page.getByRole("button", { name: "Unieważnij i wygeneruj nowy" }).click();
  await page.getByRole("button", { name: "Tak, unieważnij stary link" }).click();
  await expect(page.getByTestId("student-link")).not.toHaveText(oldLink);
  const response = await page.goto(oldLink);
  expect(response?.status()).toBe(404);
});
