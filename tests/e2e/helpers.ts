import { expect, type Page } from "@playwright/test";
import { Pool } from "pg";

export const E2E_PREFIX = "E2E";

export async function loginAsTeacher(page: Page) {
  const password = process.env.TEACHER_PASSWORD;
  if (!password) throw new Error("TEACHER_PASSWORD missing in .env.local");
  await page.goto("/teacher/login");
  await page.getByLabel("Hasło").fill(password);
  await page.getByRole("button", { name: "Zaloguj" }).click();
  await expect(page.getByRole("heading", { name: "Uczniowie" })).toBeVisible();
}

/** Removes students created by E2E runs (lessons, items and attempts cascade). */
export async function removeE2eStudents() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query("delete from students where first_name like $1", [`${E2E_PREFIX}%`]);
  await pool.end();
}

export async function gosiaLink(): Promise<string> {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query<{ access_token: string }>("select access_token from students where first_name = 'Gosia'");
  await pool.end();
  return `/u/${rows[0].access_token}`;
}
