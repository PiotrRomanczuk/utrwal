import { TRACKS, trackLabel, type CefrLevel } from "@/features/levels/levels";
import type { ExerciseInput } from "../lesson-schema";
import type { FixedExercise } from "./errors-to-fix";
import { dyslexiaRule, FIELD_RULES, ROLE, trackRules } from "./prompt-rules";
import type { PrepareBrief, PreparedLesson } from "./types";

const PROFILE_MAX = 1500;
const KNOWN_MAX = 120;

/** Level the lesson is written at: vocabulary, then grammar, then the track's target, else B1. */
export function targetLevel(brief: PrepareBrief): CefrLevel {
  const track = TRACKS.find((entry) => entry.id === brief.student.track);
  return brief.student.levels.vocabulary ?? brief.student.levels.grammar ?? track?.target ?? "B1";
}

const list = (entries: readonly string[]) => (entries.length ? entries.map((entry) => `  - ${entry}`).join("\n") : "  (none)");

function studentSection(brief: PrepareBrief): string {
  const { student } = brief;
  const levels = Object.entries(student.levels).map(([skill, level]) => `${skill} ${level}`).join(", ") || "not set";
  return `STUDENT: ${student.firstName}, track: ${trackLabel(student.track)} (${student.track}), class: ${student.grade ?? "?"}, levels: ${levels}, dyslexia: ${student.hasDyslexia ? "yes" : "no"}.
Write all English (notes, plan, exercises) at level ${targetLevel(brief)} or below; new items at that level. Lesson date: ${brief.lessonDate}.`;
}

function programSection(brief: PrepareBrief): string {
  const step = brief.programStep;
  const unit = brief.maturaUnit ? `\nMatura book unit: ${brief.maturaUnit.id} „${brief.maturaUnit.title}”.` : "";
  const planned = brief.nextPlanned || brief.digest?.nextPlanned || "";
  if (!step) return `PROGRAMME STEP: none given; continue from the teacher's plan: ${planned || "(none)"}.${unit}`;
  return `PROGRAMME STEP ${step.position}: ${step.title}
  grammar: ${step.grammar}
  theme: ${step.theme}
  output (what the student produces): ${step.output}
  notes: ${step.notes || "-"}
Teacher's plan from the last lesson: ${planned || "(none)"}${unit}`;
}

function lastLessonSection(brief: PrepareBrief): string {
  const digest = brief.digest;
  if (!digest) return "LAST LESSON: no digest.";
  return `LAST LESSON
 covered:\n${list(digest.covered)}
 unfinished:\n${list(digest.unfinished)}
 homework given:\n${list(digest.homeworkSaid)}`;
}

function mistakesSection(brief: PrepareBrief): string {
  const lesson = (brief.digest?.errors ?? []).map((error) => `${error.wrong} → ${error.right}${error.note ? ` (${error.note})` : ""}`);
  const app = brief.appErrors.map((error) => `[${error.source}] ${error.prompt} | wrote: ${error.answer} | correct: ${error.expected.join(" / ")}${error.rule ? ` | rule: ${error.rule}` : ""}`);
  return `REAL MISTAKES (the only allowed source of corrections)
 from the last lesson:\n${list(lesson)}
 from the app:\n${list(app)}`;
}

function wordsSection(brief: PrepareBrief): string {
  const candidates = brief.candidateWords.map((word) => `${word.en} (${word.level}${word.pos ? `, ${word.pos}` : ""})`).join(", ");
  return `CANDIDATE WORDS (CEFR-J, pick those that fit the topic): ${candidates || "(none)"}
KNOWN ITEMS (do not teach again): ${brief.knownItems.slice(0, KNOWN_MAX).join(", ") || "(none)"}`;
}

function fixedSection(fixed: readonly FixedExercise[]): string {
  if (!fixed.length) return "FIXED EXERCISES: none.";
  return `FIXED EXERCISES (built from real mistakes; copy each one EXACTLY as the first exercises, do not change prompt, answers or explanation):
${fixed.map((exercise) => JSON.stringify(exercise)).join("\n")}`;
}

function profileSection(brief: PrepareBrief): string {
  if (brief.profile === null || brief.profile === undefined) return "";
  const json = JSON.stringify(brief.profile);
  return `STUDENT PROFILE (teacher's notes, JSON): ${json.length > PROFILE_MAX ? `${json.slice(0, PROFILE_MAX)}…` : json}`;
}

/** Feedback from checks, the solver or the reviewer, with the previous version to repair. */
export function feedbackSection(issues: readonly string[], previous?: PreparedLesson | null): string {
  if (!issues.length) return "";
  const before = previous ? `\nPREVIOUS VERSION (keep what is good, fix the problems):\n${JSON.stringify(previous)}` : "";
  return `FIX THESE PROBLEMS OF THE PREVIOUS VERSION:\n${issues.map((issue) => `- ${issue}`).join("\n")}${before}`;
}

export function writerPrompt(brief: PrepareBrief, fixed: readonly FixedExercise[], issues: readonly string[] = [], previous?: PreparedLesson | null): string {
  return [ROLE, FIELD_RULES, trackRules(brief.student.track), dyslexiaRule(brief.student.hasDyslexia), studentSection(brief), programSection(brief), lastLessonSection(brief), mistakesSection(brief), wordsSection(brief), fixedSection(fixed), profileSection(brief), feedbackSection(issues, previous)]
    .filter(Boolean)
    .join("\n\n");
}

/** Asks for replacements of disputed exercises only (same order), keeping the rest of the lesson. */
export function exercisesRewritePrompt(brief: PrepareBrief, disputed: readonly ExerciseInput[], issues: readonly string[]): string {
  return `${ROLE}
${studentSection(brief)}
${programSection(brief)}
An independent solver could not reproduce the answer key of these ${disputed.length} exercises:
${issues.map((issue) => `- ${issue}`).join("\n")}
Return JSON {"exercises": [...]} with exactly ${disputed.length} replacement exercises in the same order and of the same type and format. Each sentence must force ONE answer; list every fully correct alternative in answers. Brackets hold only the base form, a ROOT in capitals or a Polish fragment, never the answer itself. Polish one-line explanation, context "".
Current versions:\n${disputed.map((exercise) => JSON.stringify(exercise)).join("\n")}`;
}
