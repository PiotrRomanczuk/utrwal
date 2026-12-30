import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { buildBrief, candidateWords, type PrepareBriefInput } from "../src/features/lessons/prepare/brief";
import { createOllamaDeps } from "../src/features/lessons/prepare/ollama-deps";
import { prepareLesson, type PrepareResult } from "../src/features/lessons/prepare/pipeline";
import { targetLevel } from "../src/features/lessons/prepare/prompt";
import { commandReview, writeReviewInput } from "../src/features/lessons/prepare/review-hook";
import type { PrepareBrief } from "../src/features/lessons/prepare/types";
import { isOllamaUp, ollamaTarget } from "../src/lib/llm/ollama";

/**
 * Usage: npm run lesson:prepare -- --brief <brief.json> --out <dir> [--review-cmd "<cmd>"] [--dry-run]
 *   [--host URL] [--writer gemma4:26b] [--solver qwen3.5:9b]
 * Writes <out>/lesson.json, report.json, review-input.json. Exit: 0 ready, 1 failed, 75 retry later.
 * --dry-run: never runs the review command (review-input.json is still written). No DB access ever.
 */
const EXIT = { ready: 0, failed: 1, "retry-later": 75 } as const;
const CANDIDATES = 30;

const timestamp = () => new Date().toISOString().slice(11, 19);
const log = (line: string) => console.error(`${timestamp()} ${line}`);

function readBrief(file: string): PrepareBrief {
  const raw = JSON.parse(readFileSync(file, "utf8")) as PrepareBriefInput;
  const brief = buildBrief({ ...raw, candidateWords: raw.candidateWords ?? [] });
  if (brief.candidateWords.length || !brief.programStep) return brief;
  // No candidates in the brief: draw them from CEFR-J for the programme theme.
  return { ...brief, candidateWords: candidateWords(brief.programStep.theme, targetLevel(brief), CANDIDATES, brief.knownItems) };
}

function writeOutputs(out: string, brief: PrepareBrief, result: PrepareResult): void {
  writeFileSync(path.join(out, "report.json"), `${JSON.stringify({ status: result.status, ...result.report }, null, 2)}\n`);
  if (!result.lesson) return;
  writeFileSync(path.join(out, "lesson.json"), `${JSON.stringify(result.lesson, null, 2)}\n`);
  writeReviewInput(out, { brief, lesson: result.lesson, checks: result.report.checks, round: 0 });
}

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      brief: { type: "string" },
      out: { type: "string" },
      "review-cmd": { type: "string" },
      "dry-run": { type: "boolean", default: false },
      host: { type: "string" },
      writer: { type: "string" },
      solver: { type: "string" },
    },
  });
  if (!values.brief || !values.out) {
    console.error('Usage: npm run lesson:prepare -- --brief <brief.json> --out <dir> [--review-cmd "<cmd>"] [--dry-run]');
    return EXIT.failed;
  }
  const out = path.resolve(values.out);
  mkdirSync(out, { recursive: true });
  const brief = readBrief(values.brief);
  const { host } = ollamaTarget({ host: values.host });
  if (!(await isOllamaUp({ host, model: "" }))) {
    log(`Ollama niedostępna (${host}); spróbuj później`);
    return EXIT["retry-later"];
  }
  const reviewCmd = values["dry-run"] ? undefined : values["review-cmd"];
  const deps = createOllamaDeps({ host, writer: values.writer, solver: values.solver, log, review: reviewCmd ? commandReview(out, reviewCmd, log) : undefined });
  const started = Date.now();
  log(`start: ${brief.student.firstName}, ${brief.lessonDate}, ${brief.student.track}, poziom ${targetLevel(brief)}, autor ${deps.models.writer}`);
  const result = await prepareLesson(brief, deps);
  writeOutputs(out, brief, result);
  const checks = Object.entries(result.report.checks).map(([key, check]) => `${key} ${check.ok ? "OK" : "FAIL"}`).join(", ");
  log(`koniec: ${result.status} po ${((Date.now() - started) / 60000).toFixed(1)} min, ${result.report.attempts} prób; ${checks}; wyniki w ${out}`);
  return EXIT[result.status];
}

main()
  .then((code) => process.exit(code))
  .catch((error: unknown) => {
    log(error instanceof Error ? error.message : String(error));
    // Transport errors (Windows box went to sleep mid-run) are worth a retry; bad input is not.
    const isTransport = error instanceof TypeError || (error instanceof Error && /Ollama|fetch|ECONN|terminated/i.test(error.message));
    process.exit(isTransport ? EXIT["retry-later"] : EXIT.failed);
  });
