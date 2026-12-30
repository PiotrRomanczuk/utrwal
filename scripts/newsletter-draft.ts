import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { z } from "zod";
import { buildDraft } from "../src/features/newsletter/build-draft";
import { mistakeSchema, type Mistake } from "../src/features/newsletter/content";
import { draftIssues, draftPrompt, draftTextSchema, fallbackText, type DraftText } from "../src/features/newsletter/draft-prompt";
import { sendTimeFor, weekOf } from "../src/features/newsletter/week";
import { contentFile } from "../src/lib/content-file";
import { generateJson, isOllamaUp, ollamaTarget } from "../src/lib/llm/ollama";

config({ path: ".env.local", quiet: true });

const POOL_FILE = contentFile("newsletter/mistakes.json");

/**
 * Usage: npm run newsletter:draft [-- --week 2026-11-02] [--no-llm]
 * Drafts this week's "Ściąga tygodnia" for the teacher to edit and approve in /teacher/newsletter.
 * Does nothing when the week already has an issue. Run on Thursday by ops/uwh/lesson-notes-newsletter-draft.timer.
 * Without Ollama (Windows box off) the draft gets the pool's short explanation instead of the model's text.
 */
function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function readPool(): Mistake[] {
  return z.object({ items: z.array(mistakeSchema).min(1) }).parse(JSON.parse(readFileSync(POOL_FILE, "utf8"))).items;
}

async function writer(isLlm: boolean): Promise<(mistake: Mistake) => Promise<DraftText>> {
  const target = ollamaTarget();
  if (!isLlm || !(await isOllamaUp(target))) {
    console.log(isLlm ? `Ollama nie odpowiada (${target.host}): szkic bez tekstu modelu.` : "Bez modelu (--no-llm).");
    return async (mistake) => fallbackText(mistake);
  }
  return async (mistake) => {
    const { value, issues } = await generateJson(draftPrompt(mistake), {
      ...target,
      schema: z.toJSONSchema(draftTextSchema) as Record<string, unknown>,
      parse: draftTextSchema,
      check: (draft) => draftIssues(draft, mistake),
      temperature: 0.6,
      log: (line) => console.log(`  ${line}`),
    });
    if (!value) console.log(`Model nie dał rady (${issues.slice(0, 2).join("; ")}): tekst zastępczy.`);
    return value ?? fallbackText(mistake);
  };
}

async function main() {
  const { pool } = await import("../src/db/client");
  const jobs = await import("../src/db/queries/newsletter-jobs");
  const week = arg("week") ?? weekOf();
  if (await jobs.issueExists(week)) {
    console.log(`Wydanie na tydzień ${week} już istnieje.`);
    return pool.end();
  }
  const draft = await buildDraft({
    pool: readPool(),
    used: await jobs.usedContent(),
    candidates: (level) => jobs.vocabCandidates(level),
    write: await writer(!process.argv.includes("--no-llm")),
    names: await jobs.studentNames(),
    fallback: fallbackText,
    seed: Number(week.replaceAll("-", "")),
  });
  const isCreated = await jobs.insertDraft({ week, ...draft, scheduledFor: sendTimeFor(week) });
  console.log(isCreated ? `Szkic na ${week}: „${draft.subject}” (poziomy: ${Object.keys(draft.content.levels).join(", ")}).` : `Wydanie na ${week} powstało w międzyczasie.`);
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
