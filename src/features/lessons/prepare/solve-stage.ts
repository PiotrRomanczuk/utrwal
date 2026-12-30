import { isTypedType } from "@/features/games/logic/gaps";
import { normalizeAnswer } from "@/lib/answers";
import type { ExerciseInput } from "../lesson-schema";
import { blindSolve, disputeIssues, type SolveVerdict } from "./blind-solve";
import type { PrepareDeps } from "./deps";
import type { FixedExercise } from "./errors-to-fix";
import { exerciseIssues } from "./exercise-issues";
import { exercisesRewritePrompt } from "./prompt";
import { MIN_EXERCISES } from "./quality";
import type { SolveSummary } from "./report";
import { exercisesJsonSchema, exercisesParse } from "./schema";
import type { PrepareBrief, PreparedLesson } from "./types";

/** Indices of exercises written by the model (fixed ones carry the program's own key and are not solved). */
export function modelWritten(lesson: PreparedLesson, fixed: readonly FixedExercise[]): Set<number> {
  const fixedPrompts = new Set(fixed.map((exercise) => normalizeAnswer(exercise.prompt)));
  return new Set(lesson.exercises.flatMap((exercise, index) => (!isTypedType(exercise.type) || fixedPrompts.has(normalizeAnswer(exercise.prompt)) ? [] : [index])));
}

/** Replaces disputed exercises once via the writer; the replacements keep type and position. */
async function rewrite(brief: PrepareBrief, lesson: PreparedLesson, disputed: readonly SolveVerdict[], deps: PrepareDeps): Promise<{ exercises: ExerciseInput[] | null; attempts: number }> {
  const old = disputed.map((verdict) => lesson.exercises[verdict.index]);
  const check = (value: { exercises: ExerciseInput[] }) => {
    if (value.exercises.length !== old.length) return [`Potrzebne dokładnie ${old.length} ćwiczenia, jest ${value.exercises.length}.`];
    return value.exercises.flatMap((exercise, i) => [
      ...(exercise.type !== old[i].type ? [`Ćwiczenie ${i + 1} musi mieć typ ${old[i].type}.`] : []),
      ...exerciseIssues(exercise, `Ćwiczenie ${i + 1}`),
    ]);
  };
  const result = await deps.generate(exercisesRewritePrompt(brief, old, disputeIssues(lesson.exercises, disputed)), { schema: exercisesJsonSchema(), parse: exercisesParse, check });
  return { exercises: result.value?.exercises ?? null, attempts: result.attempts };
}

/**
 * Check C: blind solve → one rewrite of disputed exercises → solve again → drop the ones still
 * disputed while at least 8 exercises remain.
 */
export async function solveStage(brief: PrepareBrief, input: PreparedLesson, fixed: readonly FixedExercise[], deps: PrepareDeps): Promise<{ lesson: PreparedLesson; summary: SolveSummary; attempts: number }> {
  const only = modelWritten(input, fixed);
  const first = await blindSolve(input.exercises, deps.solve, { only });
  const summary: SolveSummary = { solved: first.length, agreedFirst: first.filter((v) => v.agreed).length, rewritten: 0, dropped: 0, stillDisputed: [], isSolverDown: first.length > 0 && first.every((v) => v.solverAnswer === null) };
  let disputed = first.filter((verdict) => !verdict.agreed);
  if (summary.isSolverDown || !disputed.length) return { lesson: input, summary, attempts: 0 };

  deps.log(`C: ${disputed.length} ćwiczeń bez zgody rozwiązującego, przepisuję`);
  for (const verdict of disputed) {
    const exercise = input.exercises[verdict.index];
    deps.log(`  #${verdict.index + 1} ${exercise.prompt} | rozwiązujący: ${verdict.solverAnswer ?? "—"}${verdict.unsure ? " (?)" : ""} | klucz: ${exercise.answers.join(" / ")}`);
  }
  const exercises = [...input.exercises];
  const replaced = await rewrite(brief, input, disputed, deps);
  const replacements = replaced.exercises;
  if (replacements) {
    disputed.forEach((verdict, i) => (exercises[verdict.index] = replacements[i]));
    summary.rewritten = disputed.length;
    disputed = (await blindSolve(exercises, deps.solve, { only: new Set(disputed.map((verdict) => verdict.index)) })).filter((verdict) => !verdict.agreed);
  }
  const drop = new Set(disputed.map((verdict) => verdict.index));
  const canDrop = exercises.length - drop.size >= MIN_EXERCISES;
  summary.dropped = canDrop ? drop.size : 0;
  summary.stillDisputed = canDrop ? [] : disputeIssues(exercises, disputed);
  return { lesson: { ...input, exercises: canDrop ? exercises.filter((_, index) => !drop.has(index)) : exercises }, summary, attempts: replaced.attempts };
}
