import { existsSync, readFileSync } from "node:fs";
import { z } from "zod";
import { isAnswerCorrect, normalizeAnswer } from "../../src/lib/answers";
import { appendJsonl, outPath, readJsonl, timestamp } from "./common";
import { NIGHT_SPECS } from "./night-specs";
import { SPECS, type Spec } from "./tournament-specs";

/**
 * Model tournament for answer-first matura items: every model writes the context for the same 10 specs.
 * Streams the answer so slow CPU-offloaded models never hit fetch's header timeout.
 * Usage: tsx scripts/batch/tournament.ts <model> [think=1]
 */
const HOST = process.env.OLLAMA_HOST ?? "http://127.0.0.1:11434";
/** Read per run, so a long tournament can be retuned between models: {"numPredict": 16000, "only": {"<model>": ["spec-id"]}} */
type RunConfig = { numPredict?: number; promptVersion?: number; specSet?: "tournament" | "night"; only?: Record<string, string[]> };
const configFile = outPath("tournament/config.json");
const config: RunConfig = existsSync(configFile) ? (JSON.parse(readFileSync(configFile, "utf8")) as RunConfig) : {};
type Message = { role: "user" | "assistant"; content: string };
type Stats = { content: string; thinkingChars: number; evalTokens: number; evalSeconds: number };

const draftSchema = z.object({ sourceSentence: z.string().default(""), stem: z.string(), accepted: z.array(z.string()).min(1), tu: z.string() });
type Draft = z.infer<typeof draftSchema>;
const jsonSchema = {
  type: "object",
  required: ["sourceSentence", "stem", "accepted", "tu"],
  properties: { sourceSentence: { type: "string" }, stem: { type: "string" }, accepted: { type: "array", items: { type: "string" } }, tu: { type: "string" } },
};

async function chat(model: string, think: boolean, messages: Message[]): Promise<Stats> {
  const response = await fetch(`${HOST}/api/chat`, {
    method: "POST",
    body: JSON.stringify({ model, messages, stream: true, think, keep_alive: "15m", format: jsonSchema, options: { temperature: 0.6, num_ctx: 8192, num_predict: config.numPredict ?? 8000 } }),
  });
  if (!response.ok || !response.body) throw new Error(`Ollama ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const stats: Stats = { content: "", thinkingChars: 0, evalTokens: 0, evalSeconds: 0 };
  let buffer = "";
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    buffer += next.value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines.filter(Boolean)) {
      const part = JSON.parse(line) as { message?: { content?: string; thinking?: string }; eval_count?: number; eval_duration?: number; error?: string };
      if (part.error) throw new Error(part.error);
      stats.content += part.message?.content ?? "";
      stats.thinkingChars += part.message?.thinking?.length ?? 0;
      if (part.eval_count) stats.evalTokens = part.eval_count;
      if (part.eval_duration) stats.evalSeconds = part.eval_duration / 1e9;
    }
  }
  return stats;
}

function prompt(spec: Spec): string {
  const what = spec.format === "wordform"
    ? `Word formation (CKE task 8). The student sees the word ${spec.baseWord} and must write "${spec.answer}" in the gap.`
    : `Key word transformation (CKE task 9). The student sees sourceSentence and the word ${spec.keyword}, and must write "${spec.answer}" (2–5 words) in the gap of stem.`;
  return `You write one exercise for the Polish matura exam in English (B2), for an 18-year-old.
${what}
Task: ${spec.brief}
Rules:
- Exactly one gap "___" in stem. The gap must not be followed or preceded by hints in brackets.
- The context must make "${spec.answer}" the only natural answer.
- Never put "${spec.answer}"${spec.keyword ? ` or the word ${spec.keyword}` : ""} inside stem.
- Modern, natural context (study, work, technology, travel, sport, environment). Original sentences only.
- accepted: "${spec.answer}" plus any other answer that is also fully correct here (lower case, no punctuation).
- Length: 12–25 words, like a real exam sentence. Invent your own situation; avoid textbook clichés.
- Do not write the base word or the key word anywhere in stem (not even in brackets at the end).
- accepted: only answers an exam marker would accept; no plurals or variants that sound unnatural here.
- tu: ONE sentence in Polish starting with "Tu:" that quotes the words of THIS sentence which force the answer; do not just repeat the answer. Quote with single quotes 'like this', never with double or Polish quotes. End with a full stop.
- Think briefly: a few sentences of reasoning are enough.
${spec.format === "wordform" ? '- sourceSentence: ""' : "- sourceSentence: the original active sentence."}`;
}

/** First sentence of the model's "Tu:" line if it is Polish and complete; models append English reasoning after it. */
export function salvageTu(raw: string): string {
  const first = raw.trim().split(/\n/)[0].match(/^Tu:.*?[.!](?=\s|$)/)?.[0] ?? "";
  return first && /[ąćęłńóśźż]/i.test(first) && !first.includes("„") ? first : "";
}

function check(spec: Spec, draft: Draft): string[] {
  const issues: string[] = [];
  const stem = draft.stem.toLowerCase();
  if (draft.stem.split("___").length !== 2) issues.push('stem must contain exactly one "___"');
  if (/___\s*\(/.test(draft.stem) || /\)\s*___/.test(draft.stem)) issues.push("no hints in brackets next to the gap");
  if (stem.includes(spec.answer)) issues.push(`stem must not contain "${spec.answer}"`);
  if (spec.keyword && new RegExp(`\\b${spec.keyword.toLowerCase()}\\b`).test(stem)) issues.push(`stem must not contain ${spec.keyword}`);
  if (!isAnswerCorrect(spec.answer, draft.accepted)) issues.push(`accepted must include "${spec.answer}"`);
  if (spec.format === "transform" && normalizeAnswer(draft.sourceSentence).split(" ").length < 5) issues.push("sourceSentence must be a full sentence");
  // tu is optional: salvageTu() already cut it to one Polish sentence or emptied it, so it never fails an item.
  if (spec.format === "transform") {
    const source = normalizeAnswer(draft.sourceSentence);
    if (spec.sourceMustMatch && !new RegExp(spec.sourceMustMatch).test(source)) issues.push(`sourceSentence must match /${spec.sourceMustMatch}/ (same meaning as the key word)`);
    if (spec.answer.split(" ").length > 1 && source.includes(spec.answer)) issues.push("sourceSentence must not already contain the answer; write it in the other form");
    // Calibrated on the first 9 transforms: an exam stem drops only the agent and the verb phrase it rewrites.
    const words = (text: string) => text.split(" ").filter(Boolean);
    const stemWords = words(normalizeAnswer(draft.stem.replace("___", " ")));
    const answerWords = new Set(words(spec.answer));
    const sourceWords = words(source);
    const added = stemWords.filter((w) => !sourceWords.includes(w)).length;
    const dropped = sourceWords.filter((w) => !answerWords.has(w) && !stemWords.includes(w)).length;
    if (added > 3 || dropped > 4) issues.push("stem must keep the rest of sourceSentence (same words, same details) and change only the gapped part");
  }
  return issues;
}

async function main() {
  const [model, thinkArg = "1"] = process.argv.slice(2);
  if (!model) throw new Error("Podaj model");
  const think = thinkArg === "1";
  const set = config.specSet ?? "tournament";
  const file = outPath(`${set}/${model.replace(/[:/]/g, "_")}${think ? "-think" : ""}.jsonl`);
  const only = config.only?.[model];
  const done = new Set(readJsonl<{ spec: string; ok: boolean }>(file).filter((r) => r.ok).map((r) => r.spec));
  for (const spec of (set === "night" ? NIGHT_SPECS : SPECS).filter((s) => (!only || only.includes(s.id)) && !done.has(s.id))) {
    const started = Date.now();
    const messages: Message[] = [{ role: "user", content: prompt(spec) }];
    let draft: Draft | null = null;
    let issues: string[] = [];
    let stats: Stats | null = null;
    for (let attempt = 1; attempt <= 2 && !draft; attempt += 1) {
      stats = await chat(model, think, messages).catch((error: Error) => {
        issues = [`ollama: ${error.message}`];
        return null;
      });
      if (!stats) break;
      const parsed = draftSchema.safeParse((() => { try { return JSON.parse(stats.content); } catch { return null; } })());
      if (parsed.success) parsed.data.tu = salvageTu(parsed.data.tu);
      issues = parsed.success ? check(spec, parsed.data) : ["invalid JSON"];
      if (parsed.success && issues.length === 0) draft = parsed.data;
      else messages.push({ role: "assistant", content: stats.content }, { role: "user", content: `Fix and return the whole JSON again:\n- ${issues.join("\n- ")}` });
    }
    const seconds = (Date.now() - started) / 1000;
    const tokPerS = stats && stats.evalSeconds ? stats.evalTokens / stats.evalSeconds : 0;
    appendJsonl(file, { model, think, promptVersion: config.promptVersion ?? 1, numPredict: config.numPredict ?? 8000, spec: spec.id, ok: draft !== null, issues, seconds, tokPerS, thinkingChars: stats?.thinkingChars ?? 0, draft, raw: draft ? undefined : stats?.content });
    console.log(`${timestamp()} ${model} ${spec.id} ${draft ? "OK" : `FAIL ${issues.join("; ")}`} ${seconds.toFixed(0)}s ${tokPerS.toFixed(1)} tok/s`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
