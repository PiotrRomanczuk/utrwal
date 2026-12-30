import { expect, test } from "@playwright/test";
import { loginAsTeacher, gosiaLink } from "./helpers";

// Screens for the manual test report (docs/manual-tests). Runs on the seeded data of Gosia.
const SHOTS = "docs/manual-tests/shots";

test.describe("phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test("student screens on a phone", async ({ page }) => {
    const base = await gosiaLink();
    await page.goto(base);
    await expect(page.getByRole("heading", { name: "Cześć, Gosia." })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/01-home-phone.png`, fullPage: true });
    // On a lesson day the start page leads with "Wejdź do lekcji" instead of the latest-lesson card.
    await page.getByRole("link", { name: /Otwórz lekcję|Wejdź do lekcji/ }).first().click();
    // Translations are covered by default; the toggle offers to show them.
    await expect(page.getByRole("button", { name: "Pokaż tłumaczenia" })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/02-lesson-phone.png`, fullPage: true });
    await page.goto(`${base}/cwiczenia/quiz`);
    await page.getByRole("button").filter({ hasText: /^[A-D]/ }).first().click();
    await expect(page.getByRole("button", { name: "Dalej" })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/03-quiz-phone.png` });
    await page.goto(`${base}/cwiczenia/czasowniki`);
    await page.screenshot({ path: `${SHOTS}/04-verbs-phone.png` });
  });
});

test("teacher screens on a laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await loginAsTeacher(page);
  await page.getByRole("link", { name: /^Gosia/ }).first().click();
  await expect(page.getByRole("heading", { name: "Gosia" })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/05-teacher-student.png`, fullPage: true });
  await page.getByRole("link", { name: /W kuchni/ }).click();
  await expect(page.getByLabel("Tytuł")).toHaveValue(/W kuchni/);
  await page.screenshot({ path: `${SHOTS}/06-lesson-editor.png`, fullPage: true });
});
