import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { contentFile } from "../../src/lib/content-file";
import { E2E_PREFIX, loginAsTeacher, removeE2eStudents } from "./helpers";

type Exercise = { type: string; prompt: string; answers: string[] };
const { exercises } = JSON.parse(readFileSync(contentFile("seed/demo-1-travel.json"), "utf8")) as { exercises: Exercise[] };

test.beforeAll(() => {
  execSync("npx tsx scripts/seed-demo.ts", { stdio: "ignore" });
});
test.afterAll(removeE2eStudents);

/** A real drag: the pointer goes down on one element, travels and is let go over the other. */
async function drag(page: Page, from: Locator, to: Locator) {
  await from.scrollIntoViewIfNeeded();
  const [start, end] = [await from.boundingBox(), await to.boundingBox()];
  if (!start || !end) throw new Error("nothing to drag");
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 12 });
  await page.mouse.up();
}

test("sorting: a tile dragged to its group lands there, and the whole round can be sorted", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia/sortowanie?zakres=wszystko");
  const tiles = page.getByTestId("sort-tray").getByRole("button");
  await expect(tiles).toHaveCount(8);
  for (let left = 8; left > 0; left -= 1) {
    await expect(tiles).toHaveCount(left);
    const text = await tiles.first().innerText();
    const tile = exercises.find((exercise) => exercise.type === "sort" && exercise.prompt === text);
    const group = page.locator("[data-group]").filter({ has: page.getByRole("button", { name: tile?.answers[0], exact: true }) });
    await drag(page, tiles.first(), group);
    await expect(group.getByRole("listitem").filter({ hasText: text })).toBeVisible();
  }
  await expect(page.getByRole("status")).toContainText("Od razu we właściwej grupie: 8 z 8.");
  await page.getByRole("button", { name: "Dalej" }).click();
  await expect(page.getByText("8 dobrze")).toBeVisible();
});

test("order: steps dragged into place are accepted", async ({ page }) => {
  await page.goto("/u/demo/cwiczenia/kolejnosc?zakres=wszystko");
  const rows = page.getByTestId("order-steps").getByRole("button");
  await expect(rows.first()).toBeVisible();
  const texts = async () => rows.locator("[lang=en]").allInnerTexts();
  const shown = await texts();
  const steps = exercises.find((exercise) => exercise.type === "order" && exercise.answers.every((step) => shown.includes(step)))?.answers ?? [];
  for (const [position, step] of steps.entries()) {
    if ((await texts())[position] !== step) await drag(page, rows.filter({ hasText: step }), rows.nth(position));
    await expect(rows.nth(position)).toContainText(step);
  }
  await page.getByRole("button", { name: "Sprawdź" }).click();
  await expect(page.getByRole("status")).toContainText("Dobrze.");
});

test("a teacher writes a sorting board and a list of steps, and the student gets both games", async ({ page }) => {
  await loginAsTeacher(page);
  await page.getByLabel("Imię (bez nazwiska)").fill(`${E2E_PREFIX} Iga`);
  await page.getByRole("button", { name: "Dodaj ucznia" }).click();
  await page.getByText("Link ucznia").click();
  const link = await page.getByTestId("student-link").innerText();
  await page.getByRole("button", { name: "Nowa lekcja" }).click();
  await page.getByLabel("Tytuł").fill("Herbata");

  await page.getByRole("button", { name: "+ Sortowanie" }).click();
  await page.getByLabel("Pytanie nad grupami").fill("Hot or cold?");
  await page.getByRole("textbox", { name: "Grupa 1" }).fill("Hot");
  await page.getByRole("textbox", { name: "Grupa 2" }).fill("Cold");
  await page.getByRole("textbox", { name: "Kafelek 1" }).fill("tea");
  await page.getByRole("button", { name: "kafelek", exact: true }).click();
  await page.getByRole("textbox", { name: "Kafelek 2" }).fill("ice cream");
  await page.getByRole("combobox", { name: /^Grupa/ }).nth(1).selectOption("Cold");
  await page.getByRole("button", { name: "+ Kolejność" }).click();
  await page.getByLabel("Polecenie").fill("Making tea");
  for (const [index, step] of ["Boil the water", "Pour it", "Wait"].entries()) await page.getByRole("textbox", { name: `Krok ${index + 1}` }).fill(step);
  await page.getByRole("button", { name: "Opublikuj" }).click();
  await expect(page.getByText("Opublikowana")).toBeVisible();

  await page.goto(`${link}/cwiczenia`);
  await page.getByRole("link", { name: /Sortowanie do grup/ }).click();
  await page.getByRole("button", { name: "ice cream" }).click();
  await page.getByRole("button", { name: "Cold" }).click();
  await expect(page.getByText("Dobrze:")).toBeVisible();
  await page.goto(`${link}/cwiczenia`);
  await page.getByRole("link", { name: /Ułóż kolejność/ }).click();
  await expect(page.getByTestId("order-steps").getByRole("button")).toHaveCount(3);
});
