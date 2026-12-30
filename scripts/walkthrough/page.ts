import { appendFileSync, mkdirSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";

/** iPhone-sized viewport: the students read lessons on their phones. */
const PHONE = { width: 390, height: 844 };

export type Walk = { page: Page; outDir: string; base: string; close: () => Promise<void> };

export async function openWalk(base: string, outDir: string): Promise<Walk> {
  mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: PHONE, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  return { page, outDir, base, close: () => browser.close() };
}

let counter = 0;

/** Waits until the page has real content (past the loading skeleton). */
export async function settle(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => undefined);
  await page.waitForFunction(() => document.body.innerText.trim().length > 40, null, { timeout: 15_000 }).catch(() => undefined);
}

/**
 * Screenshot + what the student can see and press, appended to steps.md so the review can be
 * done from text as well as pictures.
 */
export async function shot(walk: Walk, slug: string, { full = false } = {}) {
  await settle(walk.page);
  counter += 1;
  const name = `${String(counter).padStart(2, "0")}-${slug}.png`;
  await walk.page.screenshot({ path: `${walk.outDir}/${name}`, fullPage: full });
  const url = walk.page.url().replace(walk.base, "/u/…");
  const text = (await walk.page.locator("body").innerText()).replace(/\n{2,}/g, "\n").slice(0, 1500);
  const controls = await walk.page.locator("a, button, input, [role=checkbox]").evaluateAll((nodes) =>
    nodes
      .filter((node) => (node as HTMLElement).checkVisibility?.() ?? true)
      .map((node) => {
        const el = node as HTMLInputElement;
        const label = el.getAttribute("aria-label");
        return `${el.tagName.toLowerCase()}${label ? `[${label}]` : ""}: ${(el.innerText || el.value || el.placeholder || "").trim().slice(0, 60)}`;
      })
      .filter((line) => !line.endsWith(": "))
      .slice(0, 40),
  );
  appendFileSync(`${walk.outDir}/steps.md`, `\n## ${name} · ${url}\n\n\`\`\`\n${text}\n\`\`\`\n\nControls: ${controls.join(" · ")}\n`);
  console.log(`${name}  ${url}`);
}

/** Navigates and waits for the new page, including the first (slow) compile on a dev server. */
export async function goTo(walk: Walk, path: string) {
  await walk.page.goto(`${walk.base}${path}`, { waitUntil: "load", timeout: 90_000 });
  await settle(walk.page);
}
