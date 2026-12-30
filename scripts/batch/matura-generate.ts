import { z } from "zod";
import { isAnswerCorrect, normalizeAnswer } from "../../src/lib/answers";
import { bankItemSchema, type BankItem } from "../../src/features/matura/bank-schema";
import { generateJson, isOllamaUp, ollamaTarget } from "../../src/lib/llm/ollama";
import { appendJsonl, outPath, readJsonl, timestamp } from "./common";
import { buildSlots, generatePrompt, PRIORITY_UNITS, solvePrompt, type Slot } from "./matura-prompts";

/**
 * Overnight job: original CKE-style items (draft bank). Each round generates a batch with the writer
 * model, then a second model solves every item blind; only items it answers from `accepted` are "agreed".
 * Models alternate per batch, not per item, so the 12 GB card never holds both.
 * Usage: tsx scripts/batch/matura-generate.ts [rounds=1] [batch=24]
 */
const SOLVER = process.env.SOLVER_MODEL ?? "gemma4:12b-nodraft";
const string = { type: "string" };
const jsonSchema = {
  type: "object",
  required: ["stem", "accepted", "rejected", "rule", "words"],
  properties: {
    stem: string, sourceSentence: string, keyword: string, plFragment: string, wordLimit: { type: "integer" }, rule: string,
    words: { type: "array", items: string },
    accepted: { type: "array", items: string },
    rejected: { type: "array", items: { type: "object", required: ["answer", "reason"], properties: { answer: string, reason: string } } },
  },
};
const solveSchema = z.object({ answer: z.string(), unsure: z.boolean() });
type Draft = { slot: Slot; item: BankItem };

function checkItem(slot: Slot) {
  return (raw: Record<string, unknown>): string[] => {
    const parsed = bankItemSchema.safeParse({ ...raw, unitId: slot.unitId, format: slot.format });
    if (!parsed.success) return parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    const item = parsed.data;
    const issues: string[] = [];
    if (item.stem.split("___").length !== 2) issues.push('stem must contain exactly one "___"');
    const limit = item.wordLimit ?? (slot.format === "open_cloze" ? 1 : null);
    if (limit && item.accepted.some((a) => a.trim().split(/\s+/).length > limit)) issues.push(`every accepted answer must have at most ${limit} words`);
    if (slot.format === "transform" && item.keyword && !item.accepted.every((a) => normalizeAnswer(a).includes(item.keyword!.toLowerCase())))
      issues.push(`every accepted answer must contain the keyword ${item.keyword}`);
    if (item.rejected.some((r) => isAnswerCorrect(r.answer, item.accepted))) issues.push("a rejected answer is also in accepted");
    if (!/Tu:/.test(item.rule) || !/Pułapka:/.test(item.rule)) issues.push('rule must be in Polish with "Tu:" and "Pułapka:" lines');
    return issues;
  };
}

async function generateBatch(slots: Slot[], recent: Map<string, string[]>): Promise<Draft[]> {
  const target = ollamaTarget();
  const drafts: Draft[] = [];
  for (const slot of slots) {
    const key = `${slot.unitId}:${slot.format}`;
    const result = await generateJson(generatePrompt(slot, recent.get(key) ?? []), {
      ...target, schema: jsonSchema, parse: z.record(z.string(), z.unknown()), check: checkItem(slot), keepAlive: "10m", temperature: 0.8, numCtx: 4096, numPredict: 1200,
    }).catch((error: Error) => ({ value: null, issues: [`transport: ${error.message}`], attempts: 0 }));
    console.log(`${timestamp()} gen ${key} ${result.value ? "OK" : `FAIL ${result.issues.slice(0, 2).join("; ")}`}`);
    if (!result.value) continue;
    const item = bankItemSchema.parse({ ...result.value, unitId: slot.unitId, format: slot.format });
    recent.set(key, [...(recent.get(key) ?? []), item.stem].slice(-6));
    drafts.push({ slot, item });
  }
  return drafts;
}

async function solveBatch(drafts: Draft[], file: string, generator: string): Promise<void> {
  const target = ollamaTarget({ model: SOLVER });
  for (const { slot, item } of drafts) {
    const result = await generateJson(solvePrompt(item), {
      ...target, schema: { type: "object", required: ["answer", "unsure"], properties: { answer: string, unsure: { type: "boolean" } } }, parse: solveSchema, keepAlive: "10m", temperature: 0, numCtx: 2048, numPredict: 200, attempts: 2,
    }).catch(() => ({ value: null }));
    const solved = result.value;
    const agreed = Boolean(solved && !solved.unsure && isAnswerCorrect(solved.answer, item.accepted));
    appendJsonl(file, { createdAt: new Date().toISOString(), slot, generator, solver: SOLVER, solverAnswer: solved?.answer ?? null, solverUnsure: solved?.unsure ?? null, agreed, item });
    console.log(`${timestamp()} solve ${slot.unitId}:${slot.format} ${agreed ? "AGREED" : `DISPUTED (${solved?.answer ?? "?"} vs ${item.accepted[0]})`}`);
  }
}

async function main() {
  const rounds = Number(process.argv[2] ?? 1);
  const batchSize = Number(process.argv[3] ?? 24);
  const target = ollamaTarget();
  if (!(await isOllamaUp(target))) throw new Error(`Ollama niedostępna: ${target.host}`);
  const file = outPath("matura.jsonl");
  const recent = new Map<string, string[]>();
  for (const row of readJsonl<{ slot: Slot; item: BankItem }>(file)) {
    const key = `${row.slot.unitId}:${row.slot.format}`;
    recent.set(key, [...(recent.get(key) ?? []), row.item.stem].slice(-6));
  }
  const slots = buildSlots().flatMap((slot) => (PRIORITY_UNITS.has(slot.unitId) ? [slot, slot] : [slot]));
  let cursor = readJsonl(file).length % slots.length;
  for (let round = 1; round <= rounds; round += 1) {
    const batch = Array.from({ length: batchSize }, (_, i) => slots[(cursor + i) % slots.length]);
    cursor = (cursor + batchSize) % slots.length;
    console.log(`${timestamp()} runda ${round}/${rounds}: generuje ${target.model}, rozwiązuje ${SOLVER}`);
    await solveBatch(await generateBatch(batch, recent), file, target.model);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
