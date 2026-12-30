import { execSync } from "node:child_process";
import { expect, test } from "@playwright/test";

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});

test("dictation reads the word aloud and accepts what the student heard", async ({ page }) => {
  // Headless browsers have no voices: record what would be spoken instead.
  await page.addInitScript(() => {
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    window.speechSynthesis.speak = (utterance) => void spoken.push(utterance.text);
  });
  await page.goto("/u/demo/cwiczenia/dyktando");
  await page.getByRole("button", { name: "Posłuchaj" }).click();
  const heard = await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken[0]);
  expect(heard).toBeTruthy();

  await page.getByLabel("Co słyszysz?").fill(heard);
  await page.getByRole("button", { name: "Sprawdź" }).click();
  await expect(page.getByRole("status")).toContainText("Dobrze.");
});
