import type { ZodType } from "zod";
import type { GenerateJsonResult } from "@/lib/llm/ollama";
import type { SolveAsk } from "./blind-solve";
import type { Checks } from "./report";
import type { PrepareBrief, PreparedLesson } from "./types";

/** What the writer model gets: schema for constrained decoding, zod parse and a check fed back on failure. */
export type GenerateSpec<T> = { schema: Record<string, unknown>; parse: ZodType<T>; check?: (value: T) => string[] };
export type GenerateFn = <T>(prompt: string, spec: GenerateSpec<T>) => Promise<GenerateJsonResult<T>>;

/** Reviewer verdict (Claude, wired by the integrator); issues go back to the writer. */
export type ReviewVerdict = { pass: boolean; issues: string[] };
export type ReviewFn = (brief: PrepareBrief, lesson: PreparedLesson, checks: Checks) => Promise<ReviewVerdict>;

/** Everything with side effects is injected, so the pipeline is testable without a GPU. */
export type PrepareDeps = {
  /** tok/s of a tiny generation; below MIN_TOKENS_PER_SECOND the job returns retry-later. */
  speed: () => Promise<number>;
  generate: GenerateFn;
  solve: SolveAsk;
  review?: ReviewFn;
  log: (line: string) => void;
  models: { writer: string; solver: string; reviewer: string | null };
  now?: () => Date;
};
