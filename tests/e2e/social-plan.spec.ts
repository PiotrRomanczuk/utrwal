import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { E2E_PREFIX, loginAsTeacher } from "./helpers";

const TOPIC = `${E2E_PREFIX} rolka z planu`;
const PRODUCTION = { kind: "voice", shot: "Zeszyt z góry, ręka przekreśla „'m”.", voiceover: "Mówimy po prostu: I agree. Poprawione. Do jutra.", seconds: 20 };

async function query(sql: string, params: unknown[]) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query(sql, params);
  await pool.end();
}

test.beforeAll(() =>
  query(
    "insert into social_posts (format, topic, slides, caption, platforms, series, caption_short, production, video_status, sound_name, sound_bpm) values ('reel', $1, $2, 'opis', '{tiktok,instagram,facebook}', 'wspolne', 'Krótki opis na TikToka', $3, 'todo', 'Test beat', 128)",
    [TOPIC, JSON.stringify([{ kind: "cover", title: "I'm agree" }]), JSON.stringify(PRODUCTION)],
  ),
);
test.afterAll(() => query("delete from social_posts where topic = $1", [TOPIC]));

test("a planned reel shows its script, sound and video status, and is marked as published by hand", async ({ page }) => {
  await loginAsTeacher(page);
  await page.goto("/teacher/social");
  const card = page.locator("article", { hasText: TOPIC });
  await expect(card.getByText("TikTok + IG + FB · seria: Wspólne")).toBeVisible();
  await expect(card.getByText(PRODUCTION.voiceover)).toBeVisible();
  await expect(card.getByText("Krótki opis na TikToka")).toBeVisible();
  await expect(card.getByText("dźwięk: Test beat · 128 BPM → tempo 1.875")).toBeVisible();
  await card.getByLabel("Status wideo").selectOption("recorded");
  await expect(card.getByLabel("Status wideo")).toHaveValue("recorded");

  await card.getByRole("button", { name: "Zaakceptuj" }).click();
  await card.getByRole("button", { name: "Opublikowane ręcznie" }).click();
  await expect(page.locator("section", { hasText: "Opublikowane" }).locator("article", { hasText: TOPIC })).toBeVisible();
});
