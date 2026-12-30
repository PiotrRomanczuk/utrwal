import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

test("timed transformations: key word, word limit, stopwatch that counts up, time in the summary", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia/transformacje");
  await expect(page.getByText("Transformacja · zadanie 8")).toBeVisible();
  const field = page.getByLabel("Brakujący fragment");
  const check = page.getByRole("button", { name: "Sprawdź" });
  await expect(check).toBeDisabled();

  // The clock moves on its own and never stops the round.
  await expect(page.getByTestId("stopwatch")).not.toHaveText("0:00", { timeout: 4000 });
  await expect(page.getByText(/razem ze słowem kluczem/)).toHaveCount(0);
  await field.fill("one two three four five six");
  await expect(page.getByText("Masz 6 słów.")).toBeVisible();
  await expect(page.getByText(/razem ze słowem kluczem/)).toBeVisible();

  const answers: Record<string, string> = { NEVER: "never been to", SINCE: "seen her since", FOR: "learnt English for" };
  for (let step = 0; step < 3; step += 1) {
    const keyword = (await page.locator("strong[lang=en]").innerText()).trim();
    await field.fill(answers[keyword]);
    await check.click();
    await expect(page.getByRole("status")).toContainText("Dobrze.");
    await expect(page.getByRole("status")).toContainText("Czas:");
    await page.getByRole("button", { name: "Dalej" }).click();
  }
  await expect(page.getByText("Twój czas")).toBeVisible();
  await expect(page.getByText(/średnio \d+:\d\d na zdanie/)).toBeVisible();
});
