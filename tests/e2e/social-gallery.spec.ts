import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { E2E_PREFIX, loginAsTeacher } from "./helpers";

const TOPIC = `${E2E_PREFIX} galeria slajdów`;
const SLIDES = [
  { kind: "cover", title: "Present simple" },
  { kind: "rule", title: "He/she/it", body: "Dodaj -s do czasownika." },
  { kind: "rule", title: "Przeczenie", body: "He doesn't play." },
];

async function query(sql: string, params: unknown[]) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query(sql, params);
  await pool.end();
}

test.beforeAll(() => query("insert into social_posts (format, topic, slides, caption) values ('carousel', $1, $2, 'opis')", [TOPIC, JSON.stringify(SLIDES)]));
test.afterAll(() => query("delete from social_posts where topic = $1", [TOPIC]));

test("teacher browses a carousel full size without leaving the panel", async ({ page }) => {
  await loginAsTeacher(page);
  await page.goto("/teacher/social");
  const card = page.locator("article", { hasText: TOPIC });
  await card.getByRole("button", { name: "Slajd 2" }).click();

  const dialog = page.getByRole("dialog", { name: "Podgląd slajdów" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img", { name: "Slajd 2 z 3" })).toBeVisible();

  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByRole("img", { name: "Slajd 3 z 3" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Następny slajd" })).toBeDisabled();

  await dialog.getByRole("button", { name: "Pokaż slajd 1" }).click();
  await expect(dialog.getByRole("img", { name: "Slajd 1 z 3" })).toBeVisible();
  await page.screenshot({ path: "test-results/social-gallery.png" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/social-gallery-phone.png" });

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/teacher\/social$/);
});
