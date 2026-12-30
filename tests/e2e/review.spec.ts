import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

/** Answers the question on screen, whatever game it belongs to; correctness does not matter here. */
async function answerOne(page: Page) {
  // Every game labels its question; wait for one so a freshly loaded round is not mistaken for an empty one.
  await expect(page.getByText(/^(Słówko|Wyrażenie|Jak to będzie po angielsku\?|Co znaczy po polsku\?|Wpisz brakujące słowo|Wpisz brakujące słowa|Wpisz brakujący fragment|Popraw zdanie|Ułóż to słowo po angielsku)$/).first()).toBeVisible();
  const flip = page.getByRole("button", { name: "Odwróć kartę" });
  if (await flip.isVisible()) {
    await flip.click();
    await page.getByRole("button", { name: "Umiem", exact: true }).click();
    return;
  }
  const field = page.getByLabel(/Twoja odpowiedź|Poprawne zdanie/);
  if (await field.isVisible()) {
    await field.fill("x");
  } else if (await page.getByText("Ułóż to słowo po angielsku").isVisible()) {
    const tiles = page.locator("main button").filter({ hasText: /^\p{L}$/u });
    const count = await tiles.count();
    for (let index = 0; index < count; index += 1) await tiles.nth(index).click();
  } else {
    await page.locator("main button").first().click();
  }
  if (await page.getByRole("button", { name: "Sprawdź" }).isVisible()) await page.getByRole("button", { name: "Sprawdź" }).click();
  await page.getByRole("button", { name: "Dalej" }).click();
}

test("the daily review runs its stages in a row and ends on the finish screen", async ({ page }) => {
  await page.goto("/u/demo");
  await page.getByRole("link", { name: /Powtórka dnia/ }).click();
  await page.waitForURL(/powtorka/);

  for (let stage = 1; stage <= 4; stage += 1) {
    const end = page.getByText(/koniec rundy/);
    for (let turn = 0; turn < 12 && !(await end.isVisible()); turn += 1) await answerOne(page);
    await expect(end).toBeVisible();
    const next = page.getByRole("link", { name: /Dalej:|Zakończ powtórkę/ });
    if (stage === 4 || (await next.textContent())?.includes("Zakończ")) {
      await next.click();
      break;
    }
    await next.click();
    await page.waitForURL(new RegExp(`etap=${stage}`));
  }
  await expect(page.getByRole("heading", { name: "Zrobione. Dobra robota!" })).toBeVisible();
});

test("\"Powtórz błędne\" waits until tomorrow instead of replaying the mistakes at once", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia/luki");
  const end = page.getByText(/koniec rundy/);
  for (let turn = 0; turn < 12 && !(await end.isVisible()); turn += 1) await answerOne(page);
  await expect(end).toBeVisible();
  await expect(page.getByText("Powtórz błędne: od jutra")).toBeVisible();
  await expect(page.locator('a[href*="tylko="]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Jeszcze raz" })).toBeVisible();
});
