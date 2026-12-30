import { generateJson, measureSpeed, type ChatStats } from "@/lib/llm/ollama";
import { tokensPerSecond } from "@/lib/llm/ollama-stream";
import { missingIds, solveBatchParse, solveBatchSchema, type SolveAsk } from "./blind-solve";
import type { GenerateFn, PrepareDeps, ReviewFn } from "./deps";

/** Models the tournament picked (scripts/batch/tournament.ts): gemma4:26b with thinking writes, qwen3.5:9b solves. */
export const DEFAULT_WRITER = "gemma4:26b";
export const DEFAULT_SOLVER = "qwen3.5:9b";

export type OllamaPrepareConfig = {
  host: string;
  writer?: string;
  solver?: string;
  /** Model for the speed probe; the 15 tok/s threshold was calibrated on qwen3.5:9b (night.sh). */
  probeModel?: string;
  review?: ReviewFn;
  reviewer?: string | null;
  log: (line: string) => void;
};

/** Real dependencies: LAN Ollama. Writer: thinking + streaming, 16k context; solver: temperature 0, no thinking. */
export function createOllamaDeps(config: OllamaPrepareConfig): PrepareDeps {
  const writer = config.writer ?? DEFAULT_WRITER;
  const solver = config.solver ?? DEFAULT_SOLVER;
  const onStats = (who: string) => (stats: ChatStats) =>
    config.log(`${who}: ${stats.evalTokens} tok, ${tokensPerSecond(stats.evalTokens, stats.evalSeconds).toFixed(1)} tok/s, ${stats.evalSeconds.toFixed(0)} s, myślenie ${stats.thinkingChars} znaków`);

  const generate: GenerateFn = (prompt, spec) =>
    generateJson(prompt, {
      host: config.host,
      model: writer,
      ...spec,
      think: true,
      stream: true,
      numCtx: 16384,
      numPredict: 12000,
      temperature: 0.6,
      attempts: 3,
      keepAlive: "5m",
      log: config.log,
      onStats: onStats("autor"),
    });

  const solve: SolveAsk = async (prompt, ids) => {
    const result = await generateJson(prompt, {
      host: config.host,
      model: solver,
      schema: solveBatchSchema,
      parse: solveBatchParse,
      check: (batch) => missingIds(batch, ids),
      think: false,
      stream: true,
      temperature: 0,
      numCtx: 8192,
      numPredict: 2000,
      attempts: 2,
      keepAlive: "5m",
      onStats: onStats("rozwiązujący"),
    }).catch((error: Error) => {
      config.log(`rozwiązujący: ${error.message}`);
      return null;
    });
    return result?.value ?? null;
  };

  return {
    speed: () => measureSpeed({ host: config.host, model: config.probeModel ?? DEFAULT_SOLVER }, { keepAlive: 0 }),
    generate,
    solve,
    review: config.review,
    log: config.log,
    models: { writer, solver, reviewer: config.review ? (config.reviewer ?? "command") : null },
  };
}
