import { z } from "zod";
import { generateJson, isOllamaUp, ollamaTarget } from "../../src/lib/llm/ollama";
import { appendJsonl, CEFR_ORDER, lemmaCandidates, levelMap, loadCefrj, outPath, readJsonl, timestamp, words, type CefrEntry } from "./common";

/**
 * Overnight job (LN-19 draft data): for every CEFR-J A1–B2 entry asks the local model for a Polish
 * translation, two level-appropriate example sentences, collocations and the word family.
 * Resumable: entries already in vocab.jsonl are skipped. Usage: tsx scripts/batch/vocab-enrich.ts [limit] [level]
 */
const entrySchema = z.object({
  pl: z.string().min(1),
  examples: z.array(z.object({ en: z.string().min(3), pl: z.string().min(3) })).length(2),
  collocations: z.array(z.string()).max(5),
  family: z.array(z.object({ word: z.string(), pos: z.string(), pl: z.string() })).max(6),
});
type Enriched = z.infer<typeof entrySchema>;

const jsonSchema = {
  type: "object",
  required: ["pl", "examples", "collocations", "family"],
  properties: {
    pl: { type: "string" },
    examples: { type: "array", items: { type: "object", required: ["en", "pl"], properties: { en: { type: "string" }, pl: { type: "string" } } } },
    collocations: { type: "array", items: { type: "string" } },
    family: { type: "array", items: { type: "object", required: ["word", "pos", "pl"], properties: { word: { type: "string" }, pos: { type: "string" }, pl: { type: "string" } } } },
  },
};

const MAX_WORDS: Record<string, number> = { A1: 9, A2: 12, B1: 16, B2: 20 };

function prompt(entry: CefrEntry): string {
  return `You write a learner's dictionary entry for Polish teenagers learning English.
Word: "${entry.headword}" (${entry.pos}), CEFR level ${entry.level}.
Return JSON:
- pl: the most common Polish translation(s) for this part of speech, comma separated, max 3.
- examples: exactly 2 natural English sentences using "${entry.headword}" as a ${entry.pos}, each at most ${MAX_WORDS[entry.level]} words, using only vocabulary at level ${entry.level} or easier, with a natural Polish translation. Everyday teen topics (school, family, friends, sport, phones, travel).
- collocations: up to 4 frequent English collocations with this word (e.g. "make a decision"); empty array if none.
- family: other words from the same word family (noun/verb/adjective/adverb/opposite with prefix), each with part of speech and Polish meaning; empty array if none. Only real, common English words.`;
}

function checker(entry: CefrEntry, levels: Map<string, string>) {
  const head = entry.headword.split("/")[0].toLowerCase();
  const stem = head.length > 4 ? head.slice(0, Math.max(3, head.length - 2)) : head;
  const ceiling = CEFR_ORDER[entry.level] + 1;
  return (value: Enriched): string[] => {
    const issues: string[] = [];
    for (const [i, example] of value.examples.entries()) {
      const tokens = words(example.en);
      if (!example.en.toLowerCase().includes(stem)) issues.push(`examples.${i}: sentence must contain "${head}"`);
      if (tokens.length > MAX_WORDS[entry.level] + 2) issues.push(`examples.${i}: too long (${tokens.length} words)`);
      const hard = tokens.filter((t) => {
        const level = lemmaCandidates(t).map((c) => levels.get(c)).find(Boolean);
        return level !== undefined && CEFR_ORDER[level] > ceiling;
      });
      if (hard.length > 1) issues.push(`examples.${i}: words too difficult for ${entry.level}: ${hard.join(", ")}`);
    }
    return issues;
  };
}

async function main() {
  const [limitArg, levelArg] = process.argv.slice(2);
  const target = ollamaTarget();
  if (!(await isOllamaUp(target))) throw new Error(`Ollama niedostępna: ${target.host}`);
  const file = outPath("vocab.jsonl");
  const done = new Set(readJsonl<{ key: string }>(file).map((row) => row.key));
  const all = loadCefrj();
  const levels = levelMap(all);
  const todo = all
    .filter((e) => CEFR_ORDER[e.level] <= 4 && (!levelArg || e.level === levelArg) && !done.has(`${e.headword}|${e.pos}`))
    .slice(0, limitArg ? Number(limitArg) : undefined);
  console.log(`${timestamp()} vocab: ${todo.length} do zrobienia, ${done.size} gotowych, model ${target.model}`);

  for (const [i, entry] of todo.entries()) {
    const started = Date.now();
    const result = await generateJson(prompt(entry), { ...target, schema: jsonSchema, parse: entrySchema, check: checker(entry, levels), keepAlive: "10m", temperature: 0.5, numCtx: 4096, numPredict: 900 }).catch(
      (error: Error) => ({ value: null, issues: [`transport: ${error.message}`], attempts: 0 }),
    );
    if (result.issues[0]?.startsWith("transport:")) {
      console.log(`${timestamp()} ${entry.headword} pominięte (${result.issues[0]})`);
      continue;
    }
    // Family words outside CEFR-J get level null: the model invents forms ("abandonable"), review those first.
    const family = result.value?.family.map((f) => ({ ...f, level: levels.get(f.word.toLowerCase()) ?? null }));
    const row = { key: `${entry.headword}|${entry.pos}`, ...entry, ok: result.value !== null, attempts: result.attempts, issues: result.issues, model: target.model, ...(result.value ?? {}), family };
    appendJsonl(file, row);
    console.log(`${timestamp()} [${i + 1}/${todo.length}] ${entry.level} ${entry.headword} ${row.ok ? "OK" : "FAIL"} ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
