import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

test("sentence puzzle: tiles build a sentence, the answer is checked and the round moves on", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia/ukladanka");
  await expect(page.getByText("Ułóż zdanie z tych słów")).toBeVisible();
  const check = page.getByRole("button", { name: "Sprawdź" });
  await expect(check).toBeDisabled();

  const tiles = page.locator("[data-testid=sentence-tiles] button");
  const count = await tiles.count();
  expect(count).toBeGreaterThanOrEqual(4);
  for (let tile = 0; tile < count; tile += 1) await tiles.nth(tile).click();
  await expect(tiles.first()).toBeDisabled();

  await page.getByRole("button", { name: "Cofnij słowo" }).click();
  await expect(check).toBeDisabled();
  await tiles.nth(count - 1).click();
  await check.click();
  await expect(page.getByRole("status")).toContainText(/Dobrze\.|Jeszcze nie\./);
  await page.getByRole("button", { name: "Dalej" }).click();
  await expect(page.getByRole("button", { name: "Nie wiem" })).toBeVisible();
});
