import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { E2E_PREFIX, loginAsTeacher, removeE2eStudents } from "./helpers";

test.afterAll(removeE2eStudents);

/** What anyone holding a student's link could post as her screen. */
const HOSTILE = `<html><head><meta http-equiv="refresh" content="1;url=https://evil.test/refresh"><base href="https://evil.test/">
<link rel="stylesheet" href="https://evil.test/x.css"></head>
<body onload="parent.document.title='pwned'"><h1 id="probe">Podsunięta treść</h1>
<img src="https://evil.test/pixel.png" onerror="parent.document.title='pwned'">
<div style="background:url(https://evil.test/bg.png);width:20px;height:20px"></div>
<iframe src="https://evil.test/frame"></iframe><object data="https://evil.test/o"></object><embed src="https://evil.test/e"></body></html>`;

/**
 * The teacher's browser must not contact any outside host for a forged snapshot, including the very
 * first one a fresh frame gets (the hub replays the last snapshot to a new watcher).
 */
test("a forged snapshot loads nothing from outside the app in the teacher's live view", async ({ browser, request }) => {
  const token = randomBytes(18).toString("base64url");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query<{ id: string }>("insert into students (first_name, access_token) values ($1, $2) returning id", [`${E2E_PREFIX} Live`, token]);
  await pool.end();
  const snapshot = { type: "snapshot", path: "/probe", html: HOSTILE, width: 390, height: 760, scrollX: 0, scrollY: 0 };
  expect((await request.post(`/api/live/${token}`, { data: { events: [snapshot] } })).ok()).toBe(true);

  const context = await browser.newContext();
  const outside: string[] = [];
  await context.route("https://evil.test/**", (route) => {
    outside.push(route.request().url());
    return route.fulfill({ status: 200, body: "" });
  });
  const teacher = await context.newPage();
  await loginAsTeacher(teacher);
  await teacher.goto(`/teacher/students/${rows[0].id}/live`);
  const mirror = teacher.frameLocator('iframe[title="Ekran ucznia"]');
  await expect(mirror.locator("#probe")).toBeVisible({ timeout: 15_000 });
  await teacher.waitForTimeout(2_000);

  expect(outside).toEqual([]);
  expect(await teacher.title()).not.toBe("pwned");
  expect(teacher.url()).toContain(`/teacher/students/${rows[0].id}/live`);
  await expect(mirror.locator("head > meta").first()).toHaveAttribute("http-equiv", "Content-Security-Policy");
  await expect(mirror.locator("iframe, object, embed")).toHaveCount(0);
  await context.close();
});
