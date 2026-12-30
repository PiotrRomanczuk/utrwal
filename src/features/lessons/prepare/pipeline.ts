import type { PrepareDeps } from "./deps";
import { errorsToFix, type FixedExercise } from "./errors-to-fix";
import { checkPlayable } from "./playable";
import { targetLevel, writerPrompt } from "./prompt";
import { checkPrepared } from "./quality";
import { checkA, checkB, checkC, checkD, emptyChecks, type Checks } from "./report";
import { preparedJsonSchema, preparedParse } from "./schema";
import { solveStage } from "./solve-stage";
import type { PrepareBrief, PreparedLesson, PrepareStatus, PrepReport } from "./types";
import { checkLessonVocab } from "./vocab-level";

export const MIN_TOKENS_PER_SECOND = 15;
/** Extra writer rounds after vocab/playability/review problems (the first write is round 0). */
export const MAX_REVIEW_ROUNDS = 2;

export type PrepareResult = { status: PrepareStatus; lesson: PreparedLesson | null; report: PrepReport };

/** C = blind solve + the reviewer's verdict (Claude), so the readiness report shows both. */
function withReview(c: Checks["C"], isPassed: boolean, issues: readonly string[]): Checks["C"] {
  const review = isPassed ? "recenzja OK" : `recenzja: ${issues.length} uwag`;
  return { ok: c.ok && isPassed, summary: `${c.summary}; ${review}`, details: [...c.details, ...issues] };
}

type Round = { lesson: PreparedLesson | null; checks: Checks; feedback: string[]; isReviewPassed: boolean; attempts: number };

/** b–f for one round: write (check A inside), blind solve (C), vocab (B), playable (D), optional review. */
async function runRound(brief: PrepareBrief, fixed: readonly FixedExercise[], deps: PrepareDeps, issues: readonly string[], previous: PreparedLesson | null): Promise<Round> {
  const check = (lesson: PreparedLesson) => checkPrepared(lesson, brief, fixed);
  const written = await deps.generate(writerPrompt(brief, fixed, issues, previous), { schema: preparedJsonSchema(), parse: preparedParse, check });
  if (!written.value) {
    return { lesson: null, checks: { ...emptyChecks("nie wykonano: brak lekcji po kontroli A"), A: checkA(written.issues) }, feedback: [], isReviewPassed: false, attempts: written.attempts };
  }
  deps.log(`A: lekcja po ${written.attempts} próbach`);
  const solved = await solveStage(brief, written.value, fixed, deps);
  const lesson = solved.lesson;
  const a = checkA(check(lesson));
  const b = checkB(checkLessonVocab(lesson, targetLevel(brief), [brief.student.firstName]));
  const playable = checkPlayable(lesson);
  const checks: Checks = { A: a, B: b, C: checkC(solved.summary), D: checkD(playable.rounds, playable.issues) };
  deps.log(`B: ${b.summary} | C: ${checks.C.summary} | D: ${checks.D.ok ? "OK" : playable.issues.join("; ")}`);
  const feedback = [...a.details, ...(b.ok ? [] : b.details), ...checks.D.details];
  let isReviewPassed = true;
  if (deps.review) {
    const verdict = await deps.review(brief, lesson, checks);
    deps.log(`review: ${verdict.pass ? "pass" : `${verdict.issues.length} uwag`}`);
    isReviewPassed = verdict.pass;
    if (!verdict.pass) feedback.push(...verdict.issues);
    checks.C = withReview(checks.C, verdict.pass, verdict.issues);
  }
  return { lesson, checks, feedback, isReviewPassed, attempts: written.attempts + solved.attempts };
}

/**
 * Prepares the next lesson: (a) speed probe ≥ 15 tok/s, else retry-later; (b) writer with check A;
 * (c) blind solve + one exercise rewrite + drop; (d) vocab level; (e) playable rounds; (f) optional
 * review. Problems from B, D or the review go back to the writer, at most MAX_REVIEW_ROUNDS times.
 * Ready = A–D pass; C = blind solve (disputes rewritten or dropped) + the reviewer's verdict, if any.
 */
export async function prepareLesson(brief: PrepareBrief, deps: PrepareDeps): Promise<PrepareResult> {
  const now = deps.now ?? (() => new Date());
  const report = (attempts: number, checks: Checks): PrepReport => ({ generatedAt: now().toISOString(), models: deps.models, attempts, checks });
  const speed = await deps.speed();
  deps.log(`prędkość GPU: ${speed.toFixed(1)} tok/s`);
  if (speed < MIN_TOKENS_PER_SECOND) {
    return { status: "retry-later", lesson: null, report: report(0, emptyChecks(`GPU zajęte albo Ollama niedostępna (${speed.toFixed(1)} tok/s)`)) };
  }
  const fixed = errorsToFix(brief);
  let attempts = 0;
  let issues: string[] = [];
  let best: Round | null = null;
  for (let round = 0; round <= MAX_REVIEW_ROUNDS; round += 1) {
    const result = await runRound(brief, fixed, deps, issues, best?.lesson ?? null);
    attempts += result.attempts;
    if (!result.lesson) return { status: "failed", lesson: best?.lesson ?? null, report: report(attempts, best?.checks ?? result.checks) };
    best = result;
    const isReady = result.checks.A.ok && result.checks.B.ok && result.checks.C.ok && result.checks.D.ok && result.isReviewPassed;
    if (isReady) return { status: "ready", lesson: result.lesson, report: report(attempts, result.checks) };
    issues = result.feedback;
    deps.log(`runda ${round + 1}: ${issues.length} uwag wraca do autora`);
  }
  return { status: "failed", lesson: best?.lesson ?? null, report: report(attempts, best?.checks ?? emptyChecks("brak")) };
}
