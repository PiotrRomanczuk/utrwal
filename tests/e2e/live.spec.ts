import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { E2E_PREFIX, loginAsTeacher, removeE2eStudents } from "./helpers";

// The hub keeps who is online, and replays the last picture to a new viewer, in the dev server's memory:
// a student any earlier test or run opened (Gosia) already looks online. A student created here is unknown to it.
const NAME = `${E2E_PREFIX} Live`;
const TOKEN = "e2e-live-token";
const LINK = `/u/${TOKEN}`;
const HEADING = new RegExp(`Cześć, ${NAME}`);

/** A copy of Gosia with her lessons, items and exercises: the same pages to watch, but never seen by the hub. */
async function cloneGosia(pool: Pool) {
  const { rows: [student] } = await pool.query<{ id: string }>(
    "insert into students (first_name, access_token, grade, track) select $1, $2, grade, track from students where first_name = 'Gosia' returning id",
    [NAME, TOKEN],
  );
  const { rows: lessons } = await pool.query<{ id: string }>("select l.id from lessons l join students s on s.id = l.student_id where s.first_name = 'Gosia'");
  for (const { id } of lessons) {
    const { rows: [copy] } = await pool.query<{ id: string }>(
      "insert into lessons (student_id, lesson_date, title, notes_md, corrections, is_published) select $2, lesson_date, title, notes_md, corrections, is_published from lessons where id = $1 returning id",
      [id, student.id],
    );
    await pool.query(
      "insert into items (student_id, lesson_id, kind, en, pl, example, ipa, past, past_participle, position) select $3, $2, kind, en, pl, example, ipa, past, past_participle, position from items where lesson_id = $1",
      [id, copy.id, student.id],
    );
    await pool.query(
      "insert into exercises (lesson_id, type, prompt, answers, explanation, context, options, position) select $2, type, prompt, answers, explanation, context, options, position from exercises where lesson_id = $1",
      [id, copy.id],
    );
  }
}

test.beforeAll(async () => {
  await removeE2eStudents();
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await cloneGosia(pool);
  await pool.end();
});

test.afterAll(removeE2eStudents);

/** Two browsers: the student practises, the teacher watches her screen and pointer in the live view. */
test("the teacher sees the student's page, clicks and typing live", async ({ browser }) => {
  const teacher = await browser.newPage();
  await loginAsTeacher(teacher);
  await teacher.getByRole("link", { name: NAME }).first().click();
  await teacher.getByRole("link", { name: "Podgląd na żywo" }).click();
  await expect(teacher.getByText("Nie otworzyła jeszcze swojego linku").or(teacher.getByText("Nieaktywna"))).toBeVisible();

  const studentContext = await browser.newContext({ viewport: { width: 390, height: 760 } });
  const student = await studentContext.newPage();
  await student.goto(LINK);
  await expect(student.getByRole("heading", { name: HEADING })).toBeVisible();

  // Student is reported online and her page shows up inside the teacher's frame.
  await expect(teacher.getByText("Na stronie teraz")).toBeVisible({ timeout: 15_000 });
  const mirror = teacher.frameLocator('iframe[title="Ekran ucznia"]');
  await expect(mirror.getByRole("heading", { name: HEADING })).toBeVisible({ timeout: 15_000 });
  await expect(teacher.getByText("390×760")).toBeVisible();

  // The frame follows her scrolling, so a long page can be watched to its end.
  const frameScrollY = () =>
    teacher.locator('iframe[title="Ekran ucznia"]').evaluate((frame: HTMLIFrameElement) => frame.contentWindow?.scrollY ?? -1);
  await student.evaluate(() => window.scrollTo(0, 400));
  await expect.poll(frameScrollY, { timeout: 5_000 }).toBeGreaterThan(300);
  await student.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(frameScrollY, { timeout: 5_000 }).toBe(0);

  // A tap on the student's phone is drawn on the teacher's screen.
  await student.mouse.click(200, 300);
  await expect(teacher.locator(".live-ripple")).toHaveCount(1, { timeout: 5_000 });

  // Navigation and typing in a game follow along.
  await student.goto(`${LINK}/cwiczenia/luki`);
  const answer = student.getByRole("textbox").first();
  await answer.fill("hello");
  await expect(mirror.locator('input[value="hello"]')).toHaveCount(1, { timeout: 10_000 });
  await expect(teacher.getByText(/\/cwiczenia\/luki/)).toBeVisible();
  await expect(teacher.getByText(/^Wpisuje/)).toBeVisible();
  await expect(teacher.getByText("hello", { exact: true })).toBeVisible();

  // Nothing about watching is persisted and the student page keeps working.
  await expect(student.getByRole("textbox").first()).toHaveValue("hello");

  // Dictation: the teacher sees which word was played and can play it herself.
  await student.goto(`${LINK}/cwiczenia/dyktando`);
  await expect(teacher.getByText(/\/cwiczenia\/dyktando/)).toBeVisible({ timeout: 10_000 });
  await student.getByRole("button", { name: "Posłuchaj" }).click();
  await expect(teacher.getByText(/^Odtworzono/)).toBeVisible({ timeout: 5_000 });
  await expect(teacher.getByRole("button", { name: /Odtwórz u siebie/ })).toBeVisible();

  await studentContext.close();
  await teacher.close();
});

test("the live stream needs a teacher session and the demo student is never relayed", async ({ request }) => {
  const stream = await request.get("/api/live-watch/00000000-0000-0000-0000-000000000000");
  expect(stream.status()).toBe(401);
  const demo = await request.post("/api/live/demo", { data: { events: [{ type: "hello" }] } });
  expect(await demo.json()).toEqual({ watching: false });
  const unknown = await request.post("/api/live/not-a-real-token", { data: { events: [{ type: "hello" }] } });
  expect(unknown.status()).toBe(404);
});
