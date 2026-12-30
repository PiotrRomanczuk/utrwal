import { describe, expect, it, vi } from "vitest";
import type { GenerateJsonResult } from "@/lib/llm/ollama";
import type { SolveAsk, SolveBatch } from "./blind-solve";
import type { GenerateFn, GenerateSpec, PrepareDeps } from "./deps";
import { demoBrief, demoLesson } from "./fixtures";
import { prepareLesson } from "./pipeline";
import type { PreparedLesson } from "./types";

/** Writer mock: answers lesson prompts and exercise rewrites from queues, running the real parse + check. */
function writer(lessons: PreparedLesson[], rewrites: unknown[] = []) {
  const prompts: string[] = [];
  const generate = vi.fn(async <T,>(prompt: string, spec: GenerateSpec<T>): Promise<GenerateJsonResult<T>> => {
    prompts.push(prompt);
    const raw = prompt.includes('{"exercises": [...]}') ? rewrites.shift() : lessons.shift();
    const parsed = spec.parse.safeParse(raw);
    if (!parsed.success) return { value: null, issues: ["schema"], attempts: 3 };
    const issues = spec.check?.(parsed.data) ?? [];
    return issues.length ? { value: null, issues, attempts: 3 } : { value: parsed.data, issues: [], attempts: 1 };
  });
  return { generate: generate as unknown as GenerateFn, prompts, calls: generate };
}

/** Solver mock: answers every id with the key, except the given wrong answers per prompt fragment. */
function solver(lesson: () => PreparedLesson, wrong: Record<string, string> = {}): SolveAsk {
  return async (prompt, ids): Promise<SolveBatch> => ({
    answers: ids.map((id) => {
      const exercise = lesson().exercises[id - 1];
      const override = Object.entries(wrong).find(([fragment]) => exercise.prompt.includes(fragment) && prompt.includes(fragment));
      return { id, answer: override ? override[1] : exercise.answers[0], unsure: false };
    }),
  });
}

function deps(overrides: Partial<PrepareDeps>): PrepareDeps {
  return {
    speed: async () => 40,
    generate: writer([demoLesson()]).generate,
    solve: solver(() => demoLesson()),
    log: () => {},
    models: { writer: "gemma4:26b", solver: "qwen3.5:9b", reviewer: null },
    now: () => new Date("2026-10-22T03:00:00Z"),
    ...overrides,
  };
}

describe("prepareLesson", () => {
  it("returns retry-later without touching the writer when the GPU is busy", async () => {
    const { generate, calls } = writer([demoLesson()]);
    const result = await prepareLesson(demoBrief(), deps({ speed: async () => 3, generate }));
    expect(result.status).toBe("retry-later");
    expect(calls).not.toHaveBeenCalled();
    expect(result.report.checks.A.summary).toMatch(/3\.0 tok\/s/);
  });

  it("is ready when all checks pass, and the fixed exercises are in the writer prompt", async () => {
    const { generate, prompts } = writer([demoLesson()]);
    const result = await prepareLesson(demoBrief(), deps({ generate }));
    expect(result.status).toBe("ready");
    expect(result.report).toMatchObject({ generatedAt: "2026-10-22T03:00:00.000Z", attempts: 1, models: { writer: "gemma4:26b" } });
    expect(Object.values(result.report.checks).every((check) => check.ok)).toBe(true);
    expect(prompts[0]).toContain('"prompt":"Never I have seen such a beautiful view."');
    expect(prompts[0]).toContain('"prompt":"I am living here since 2020."');
  });

  it("rewrites a disputed exercise once and keeps the replacement when the solver agrees", async () => {
    let current = demoLesson();
    const replacement = { type: "gap", prompt: "Seldom ___ (we / travel) so far.", answers: ["have we travelled"], explanation: "Inwersja po seldom.", context: "" };
    const { generate } = writer([demoLesson()], [{ exercises: [replacement] }]);
    const solve: SolveAsk = async (prompt, ids) => solver(() => current, { "Rarely ___": "I have had" })(prompt, ids);
    const result = await prepareLesson(demoBrief(), deps({ generate, solve: async (prompt, ids) => {
      if (prompt.includes("Seldom")) current = { ...current, exercises: current.exercises.map((e) => (e.prompt.startsWith("Rarely") ? { ...replacement, context: null, type: "gap" as const } : e)) };
      return solve(prompt, ids);
    } }));
    expect(result.status).toBe("ready");
    expect(result.report.checks.C.summary).toBe("5/6 zgodnych za 1. razem; przepisane 1, usunięte 0");
    expect(result.lesson?.exercises.some((exercise) => exercise.prompt.startsWith("Seldom"))).toBe(true);
  });

  it("drops a still-disputed exercise only while 8 remain", async () => {
    const extra = { type: "gap" as const, prompt: "Under no circumstances ___ (you / open) this door.", answers: ["should you open"], explanation: "Inwersja.", context: null };
    const lesson = demoLesson({ exercises: [...demoLesson().exercises, extra] });
    const { generate } = writer([lesson], [{ exercises: [{ ...extra, context: "" }] }]);
    const result = await prepareLesson(demoBrief(), deps({ generate, solve: solver(() => lesson, { "Under no": "you should open" }) }));
    expect(result.status).toBe("ready");
    expect(result.lesson?.exercises).toHaveLength(8);
    expect(result.report.checks.C).toMatchObject({ ok: true, summary: "6/7 zgodnych za 1. razem; przepisane 1, usunięte 1" });
  });

  it("feeds review issues back to the writer and gives up after two extra rounds", async () => {
    const { generate, prompts } = writer([demoLesson(), demoLesson(), demoLesson()]);
    const review = vi.fn(async () => ({ pass: false, issues: ["Plan: rozgrzewka za długa"] }));
    const result = await prepareLesson(demoBrief(), deps({ generate, review }));
    expect(review).toHaveBeenCalledTimes(3);
    expect(prompts[1]).toContain("- Plan: rozgrzewka za długa");
    expect(prompts[1]).toContain("PREVIOUS VERSION");
    expect(result.status).toBe("failed");
    expect(result.lesson).not.toBeNull();
  });

  it("fails with check A details when the writer never produces a valid lesson", async () => {
    const { generate } = writer([demoLesson({ planMd: "## 0–5 · Start" })]);
    const result = await prepareLesson(demoBrief(), deps({ generate }));
    expect(result.status).toBe("failed");
    expect(result.lesson).toBeNull();
    expect(result.report.checks.A.details).toContain("planMd: etapy sumują się do 5 min, a lekcja trwa 60 min.");
    expect(result.report.attempts).toBe(3);
  });
});
