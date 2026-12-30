import type { ZodType } from "zod";
import { readChatStream, tokensPerSecond, type ChatStats } from "./ollama-stream";

export type { ChatStats } from "./ollama-stream";

/** Where the local model runs. Defaults come from app.env on uwh (`OLLAMA_HOST`, `OLLAMA_MODEL`). */
export type OllamaTarget = { host: string; model: string };

export type GenerateJsonOptions<T> = OllamaTarget & {
  /** JSON Schema handed to Ollama's constrained decoding (`format`). Optional fields it must fill go in `required`. */
  schema: Record<string, unknown>;
  /** Parses the model's JSON; its issues are fed back to the model. */
  parse: ZodType<T>;
  /** Checks the schema cannot express; returns human-readable problems, empty when fine. */
  check?: (candidate: T) => string[];
  attempts?: number;
  numCtx?: number;
  numPredict?: number;
  temperature?: number;
  /** How long Ollama keeps the model loaded; 0 (default) frees the GPU, batch jobs pass e.g. "10m". */
  keepAlive?: number | string;
  /** Let a thinking model reason before answering (gemma4 needs it for lessons). Default false. */
  think?: boolean;
  /** Stream the answer; needed with `think`, so minutes of reasoning never hit fetch timeouts. Default false. */
  stream?: boolean;
  /** Called after every chat turn with token statistics (only when streaming). */
  onStats?: (stats: ChatStats) => void;
  log?: (line: string) => void;
};

export type GenerateJsonResult<T> = { value: T | null; issues: string[]; attempts: number };

type Message = { role: "system" | "user" | "assistant"; content: string };

export const DEFAULT_MODEL = "qwen3.5:9b";
export const DEFAULT_HOST = "http://127.0.0.1:11434";

/** Host and model from the environment, with the LAN defaults used by every script. */
export function ollamaTarget(overrides: Partial<OllamaTarget> = {}): OllamaTarget {
  return { host: overrides.host ?? process.env.OLLAMA_HOST ?? DEFAULT_HOST, model: overrides.model ?? process.env.OLLAMA_MODEL ?? DEFAULT_MODEL };
}

/** Builds the request body for one chat turn. `keep_alive: 0` (default) unloads the model right after the answer (GPU power). */
export function chatRequestBody<T>(options: GenerateJsonOptions<T>, messages: Message[]): Record<string, unknown> {
  return {
    model: options.model,
    messages,
    stream: options.stream ?? false,
    think: options.think ?? false,
    keep_alive: options.keepAlive ?? 0,
    format: options.schema,
    options: { temperature: options.temperature ?? 0.4, num_ctx: options.numCtx ?? 8192, num_predict: options.numPredict ?? 4000 },
  };
}

async function chat<T>(options: GenerateJsonOptions<T>, messages: Message[]): Promise<string> {
  const response = await fetch(`${options.host}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(chatRequestBody(options, messages)),
  });
  if (!response.ok) throw new Error(`Ollama ${response.status}: ${(await response.text()).slice(0, 200)}`);
  if (options.stream) {
    if (!response.body) throw new Error("Ollama: pusta odpowiedź strumienia");
    const stats = await readChatStream(response.body);
    options.onStats?.(stats);
    return stats.content;
  }
  const payload = (await response.json()) as { message?: { content?: unknown } };
  if (typeof payload.message?.content !== "string") throw new Error("Ollama: odpowiedź bez message.content");
  return payload.message.content;
}

function issuesOf<T>(options: GenerateJsonOptions<T>, content: string): { value: T | null; issues: string[] } {
  let candidate: unknown;
  try {
    candidate = JSON.parse(content);
  } catch {
    return { value: null, issues: ["Odpowiedź nie jest poprawnym JSON"] };
  }
  const parsed = options.parse.safeParse(candidate);
  if (!parsed.success) return { value: null, issues: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`) };
  const issues = options.check?.(parsed.data) ?? [];
  return { value: issues.length === 0 ? parsed.data : null, issues };
}

/**
 * Asks the model for one JSON value and feeds every violation (schema or check) back
 * until it validates or the attempts run out. Never throws on bad output, only on transport errors.
 */
export async function generateJson<T>(prompt: string, options: GenerateJsonOptions<T>): Promise<GenerateJsonResult<T>> {
  const messages: Message[] = [{ role: "user", content: prompt }];
  const maxAttempts = options.attempts ?? 3;
  let issues: string[] = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const content = await chat(options, messages);
    const result = issuesOf(options, content);
    if (result.value !== null) return { value: result.value, issues: [], attempts: attempt };
    issues = result.issues;
    options.log?.(`próba ${attempt}: ${issues.length} naruszeń (${issues.slice(0, 3).join("; ")})`);
    const repair = issues[0] === "Odpowiedź nie jest poprawnym JSON" ? "Return only valid JSON for the schema." : `Fix these problems and return the whole answer again:\n- ${issues.join("\n- ")}`;
    messages.push({ role: "assistant", content }, { role: "user", content: repair });
  }
  return { value: null, issues, attempts: maxAttempts };
}

/** True when the Ollama host answers; jobs skip quietly instead of failing when the Windows box is off. */
export async function isOllamaUp(target: OllamaTarget, timeoutMs = 5000): Promise<boolean> {
  try {
    const response = await fetch(`${target.host}/api/version`, { signal: AbortSignal.timeout(timeoutMs) });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Speed probe like night.sh's speed(): tok/s of a tiny prompt (load time not counted). A game on the
 * Windows box drops it from ~50 to ~1.5, so jobs wait instead of grinding. 0 when Ollama does not answer.
 */
export async function measureSpeed(target: OllamaTarget, { keepAlive = "5m", timeoutMs = 180_000 }: { keepAlive?: number | string; timeoutMs?: number } = {}): Promise<number> {
  try {
    const response = await fetch(`${target.host}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: target.model, prompt: "Count from 1 to 20.", stream: false, think: false, keep_alive: keepAlive, options: { num_predict: 60 } }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return 0;
    const payload = (await response.json()) as { eval_count?: number; eval_duration?: number };
    return tokensPerSecond(payload.eval_count ?? 0, (payload.eval_duration ?? 0) / 1e9);
  } catch {
    return 0;
  }
}
