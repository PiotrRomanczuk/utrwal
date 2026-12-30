import { writeFileSync } from "node:fs";
import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { playRound } from "./games";
import { goTo, openWalk, shot } from "./page";

config({ path: ".env.local" });

/**
 * Walks the student app on a phone the way the student will: start page → today's/latest lesson →
 * every homework game to the end of its round → daily review → back to the start page.
 * Screenshots and a text dump of every step land in docs/walkthroughs/<date>-<imię>/.
 *
 * Usage: npm run walkthrough -- <imię> [--url http://localhost:3123] [--out <dir>] [--only <gra>]
 * --only plays just that game on the latest lesson (for re-checking one fix).
 * Needs a running app (default: `npx next dev -p 3123`) on the database from .env.local
 * (copy production there first: ops/local/prod-to-local.sh). Never point it at production.
 */
async function main() {
  const [firstName, ...rest] = process.argv.slice(2);
  if (!firstName) {
    console.error("Usage: npm run walkthrough -- <imię> [--url http://localhost:3123] [--out <dir>]");
    process.exit(1);
  }
  const option = (flag: string) => (rest.includes(flag) ? rest[rest.indexOf(flag) + 1] : undefined);
  const url = option("--url") ?? "http://localhost:3123";
  if (/romanczuk\.online/.test(url)) throw new Error("Walkthroughs record real attempts: never run against production.");
  const outDir = option("--out") ?? `docs/walkthroughs/${new Date().toISOString().slice(0, 10)}-${firstName}`;
  const only = option("--only");

  const token = await findToken(firstName);
  const walk = await openWalk(`${url}/u/${token}`, outDir);
  writeFileSync(`${outDir}/steps.md`, `# Przejście strony ucznia: ${firstName}\n\n_${new Date().toISOString().slice(0, 16).replace("T", " ")}_ · telefon 390×844 · ${url}\n`);

  await goTo(walk, "");
  await shot(walk, "start");
  await shot(walk, "start-caly", { full: true });
  const lessonHref = await walk.page.getByRole("link", { name: /Wejdź do lekcji|Otwórz lekcję/ }).first().getAttribute("href");
  if (!lessonHref) throw new Error("No published lesson on the start page.");

  await goTo(walk, lessonHref.replace(/^.*?\/lekcje/, "/lekcje"));
  await shot(walk, "lekcja");
  await shot(walk, "lekcja-cala", { full: true });
  const gameLinks = await walk.page.locator("a[href*='/cwiczenia/']").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href") ?? ""));
  const lessonId = lessonHref.replace(/^.*\/lekcje\//, "");
  const chosen = only ? [`/cwiczenia/${only}?lekcja=${lessonId}`] : [...new Set(gameLinks)];

  for (const href of chosen) {
    const game = href.replace(/^.*\/cwiczenia\//, "").replace(/\?.*$/, "");
    await goTo(walk, href.replace(/^.*?\/cwiczenia/, "/cwiczenia"));
    await playRound(walk, game);
  }

  if (!only) {
    await goTo(walk, "/powtorka");
    await playRound(walk, "powtorka");
  }
  await goTo(walk, "");
  await shot(walk, "start-po-grach", { full: true });
  await walk.close();
  console.log(`\nDone: ${outDir}/steps.md`);
}

async function findToken(firstName: string): Promise<string> {
  const { db, pool } = await import("../../src/db/client");
  const { students } = await import("../../src/db/schema");
  const rows = await db.select({ token: students.accessToken }).from(students).where(eq(students.firstName, firstName));
  await pool.end();
  if (rows.length !== 1) throw new Error(`Found ${rows.length} students named "${firstName}" (need exactly one).`);
  return rows[0].token;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
