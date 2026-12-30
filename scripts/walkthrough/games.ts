import type { Page } from "@playwright/test";
import { shot, type Walk } from "./page";

const MAX_STEPS = 24;
const NAV = /Zakończ|Dalej|Podpowiedź|Nie wiem|Sprawdź|Zgłoś|Pokaż|Odtwórz|Posłuchaj|Open Next/;

const visibleButton = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" }).filter({ visible: true });
const has = async (page: Page, name: string | RegExp) => (await visibleButton(page, name).count()) > 0;

/**
 * Plays one round the way a student who does not know the topic yet would: a wrong answer first,
 * then "Nie wiem", then a hint, then "Nie wiem" to the end. Every distinct state is captured.
 */
export async function playRound(walk: Walk, game: string) {
  const { page } = walk;
  await shot(walk, `${game}-start`);
  for (let step = 1; step <= MAX_STEPS; step += 1) {
    await page.waitForTimeout(700);
    const text = await page.locator("body").innerText();
    if (process.env.WALK_DEBUG) console.log(`  step ${step}: ${text.replace(/\s+/g, " ").slice(0, 90)}`);
    if (/KONIEC RUNDY/.test(text)) {
      await shot(walk, `${game}-podsumowanie`);
      await shot(walk, `${game}-podsumowanie-cale`, { full: true });
      return;
    }
    const inputs = page.locator("input[type=text], input:not([type]), textarea").filter({ visible: true });
    if (await inputs.count()) await answerTyped(walk, game, step, inputs);
    else if (await has(page, "Odwróć kartę")) await answerFlashcard(page, step);
    else if (!(await answerChoice(walk, game, step))) return;
    const next = visibleButton(page, /^(Dalej|Następn|Kontynuuj)/);
    if (await next.count()) await next.first().click();
  }
}

async function answerTyped(walk: Walk, game: string, step: number, inputs: ReturnType<Page["locator"]>) {
  const { page } = walk;
  if (step !== 1 && step !== 3 && (await has(page, "Nie wiem"))) {
    await visibleButton(page, "Nie wiem").first().click();
    if (step === 2) await shot(walk, `${game}-nie-wiem`);
    return;
  }
  if (step === 3 && (await has(page, "Podpowiedź"))) {
    await visibleButton(page, "Podpowiedź").first().click();
    await shot(walk, `${game}-podpowiedz`);
  }
  const count = await inputs.count();
  for (let i = 0; i < count; i += 1) await inputs.nth(i).fill(step === 1 ? "will rain" : "x");
  if (await has(page, "Sprawdź")) await visibleButton(page, "Sprawdź").first().click();
  if (step <= 3) await shot(walk, `${game}-${step}-po-sprawdzeniu`);
}

async function answerFlashcard(page: Page, step: number) {
  await visibleButton(page, "Odwróć kartę").first().click();
  await page.waitForTimeout(500);
  await visibleButton(page, step % 2 ? "Umiem" : "Jeszcze nie umiem").first().click();
}

/**
 * Choice games (quiz, true/false): picks a different option each time. Only buttons inside <main> count,
 * so floating ones (bug report, dev tools) are never "answers". Returns false when nothing is pressable.
 */
async function answerChoice(walk: Walk, game: string, step: number): Promise<boolean> {
  const choices = walk.page.locator("main").getByRole("button").filter({ visible: true }).filter({ hasNotText: NAV });
  const count = await choices.count();
  if (count === 0) {
    await shot(walk, `${game}-bez-przyciskow`);
    return false;
  }
  await choices.nth(step % count).click();
  if (step <= 2) await shot(walk, `${game}-${step}-po-odpowiedzi`);
  return true;
}
