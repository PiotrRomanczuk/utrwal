import { expect, type Locator } from "@playwright/test";

/**
 * Waits until React has attached its handlers to a server-rendered element. The markup (and autofocus)
 * is there a moment earlier, and a key pressed in that gap goes nowhere.
 */
export async function expectHydrated(element: Locator): Promise<void> {
  await expect
    .poll(() => element.evaluate((node) => Object.keys(node).some((key) => key.startsWith("__reactProps"))))
    .toBe(true);
}
