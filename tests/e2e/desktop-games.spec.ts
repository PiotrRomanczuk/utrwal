import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import { expectHydrated } from "./hydrated";

// Browser window on a 16-inch MacBook Pro.
test.use({ viewport: { width: 1728, height: 990 } });

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

test("quiz on a laptop: played with the keyboard, everything fits, side panels follow the round", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia/quiz");
  const history = page.getByRole("region", { name: "Przebieg rundy" });
  await expect(history).toContainText("Tu zbiorą się pytania");
  const next = page.getByRole("button", { name: "Dalej" });
  await expectHydrated(page.getByRole("button", { name: /^A/ }));

  for (const key of ["a", "2"]) {
    await page.keyboard.press(key);
    await expect(next).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Enter");
    await expect(next).toHaveCount(0);
  }
  await expect(history.getByRole("listitem")).toHaveCount(2);
});

test("flashcards on a laptop: space turns the card, an arrow rates it", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia/fiszki");
  const turn = page.getByRole("button", { name: "Odwróć kartę" });
  await expect(turn).toBeFocused();
  await expectHydrated(turn);
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Umiem", exact: true })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("region", { name: "Wynik rundy" })).toContainText("1do powtórki");
});

test("a phone sees neither the side panels nor the keys", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/u/demo/cwiczenia/quiz");
  await expect(page.getByRole("button", { name: /^A/ })).toBeVisible();
  for (const name of ["Przebieg rundy", "Wynik rundy"]) await expect(page.getByRole("region", { name })).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Klawisze" })).toHaveCount(0);
});
