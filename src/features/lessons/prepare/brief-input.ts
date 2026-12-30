import { addDays } from "@/lib/dates";
import { fullSentence } from "@/features/games/logic/sentence";
import type { Question } from "@/features/games/types";
import type { PrepareBriefInput } from "./brief";
import { lessonDigest, type AppError, type LessonDigest } from "./types";

const NEXT_TIME = /Następnym razem[^:\n]*:\s*([^\n]+)/i;

/** "Następnym razem: …" from the teacher's notes of the last lesson; empty when there is none. */
export function nextPlannedFrom(teacherNotesMd: string | null | undefined): string {
  return NEXT_TIME.exec(teacherNotesMd ?? "")?.[1]?.trim() ?? "";
}

/** The Claude digest file: `{found: false}`, garbage or a missing file all mean "no digest". */
export function digestFrom(raw: unknown): LessonDigest | null {
  if (!raw || typeof raw !== "object" || (raw as { found?: unknown }).found !== true) return null;
  const parsed = lessonDigest.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/** Date of the previous regular lesson: one week before the lesson being prepared. */
export function lastLessonDate(lessonDate: string): string {
  return addDays(lessonDate, -7);
}

type GameMiss = { game?: string; type?: Question["type"] | null; prompt: string | null; en: string | null; answer: string | null; answers: string[] | null; explanation: string | null };

/** A wrong game answer as an app error: an exercise keeps its prompt and key, a word item asks for `en`. */
export function gameMissToError(miss: GameMiss): AppError | null {
  if (!miss.answer?.trim()) return null;
  // A tile in the wrong group or a wrong order cannot be retyped as a sentence with a gap.
  if (miss.type === "sort" || miss.type === "order") return null;
  if (miss.game === "ukladanka" && miss.prompt && miss.answers?.length) {
    // The student wrote a whole sentence, so the key is the whole sentence too, not the gap's words.
    const sentence = miss.type ? fullSentence({ type: miss.type, prompt: miss.prompt, answers: miss.answers }) : null;
    if (!sentence) return null;
    return { source: "game", prompt: miss.prompt, answer: miss.answer, expected: [sentence], rule: `Szyk zdania (układanka z kafelków).${miss.explanation ? ` ${miss.explanation}` : ""}` };
  }
  if (miss.prompt && miss.answers?.length) return { source: "game", prompt: miss.prompt, answer: miss.answer, expected: miss.answers, ...(miss.explanation ? { rule: miss.explanation } : {}) };
  if (miss.en) return { source: "game", prompt: miss.en, answer: miss.answer, expected: [miss.en] };
  return null;
}

type MaturaMiss = { stem: string; answer: string; accepted: string[]; rule: string };

export function maturaMissToError(miss: MaturaMiss): AppError {
  return { source: "matura", prompt: miss.stem, answer: miss.answer, expected: miss.accepted, ...(miss.rule ? { rule: miss.rule } : {}) };
}

type StudentRow = { firstName: string; track: PrepareBriefInput["student"]["track"]; grade: string; hasDyslexia: boolean; profile: unknown };
type StepRow = { position: number; title: string; grammar: string; theme: string; output: string; notes: string } | null;

export type BriefParts = {
  student: StudentRow;
  levels: PrepareBriefInput["student"]["levels"];
  lessonDate: string;
  step: StepRow;
  teacherNotesMd: string | null;
  digest: unknown;
  appErrors: AppError[];
  knownItems: string[];
  maturaUnit: { id: string; title: string } | null;
};

/** Raw brief for `buildBrief` from what the database and the digest file hold. */
export function toBriefInput(parts: BriefParts): PrepareBriefInput {
  return {
    student: { firstName: parts.student.firstName, track: parts.student.track, levels: parts.levels, grade: parts.student.grade || null, hasDyslexia: parts.student.hasDyslexia },
    lessonDate: parts.lessonDate,
    programStep: parts.step,
    maturaUnit: parts.maturaUnit,
    nextPlanned: nextPlannedFrom(parts.teacherNotesMd),
    digest: digestFrom(parts.digest),
    appErrors: parts.appErrors,
    knownItems: parts.knownItems,
    candidateWords: [],
    profile: parts.student.profile ?? null,
  };
}
