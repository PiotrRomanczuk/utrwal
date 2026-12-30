import type { z } from "zod";
import type { CefrLevel } from "@/features/levels/levels";
import { normalizeAnswer } from "@/lib/answers";
import { loadCefrj, pickCandidates, type CefrEntry } from "./cefr";
import { scrubDeep, scrubText } from "./privacy";
import { prepareBrief, type AppError, type BriefError, type CandidateWord, type PrepareBrief } from "./types";

export const MAX_ERRORS = 12;
const MAX_KNOWN = 300;
const MAX_CANDIDATES = 40;

export type PrepareBriefInput = z.input<typeof prepareBrief>;

function uniqueBy<T>(list: readonly T[], key: (entry: T) => string): T[] {
  const seen = new Set<string>();
  return list.filter((entry) => {
    const id = key(entry);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

const uniqueText = (list: readonly string[]) => uniqueBy(list.map((entry) => entry.trim()).filter(Boolean), (entry) => entry.toLowerCase());

/** App mistakes repeated most often first; one entry per prompt + wrong answer. */
function rankAppErrors(errors: readonly AppError[]): AppError[] {
  const key = (error: AppError) => `${normalizeAnswer(error.prompt)}|${normalizeAnswer(error.answer)}`;
  const counts = new Map<string, number>();
  for (const error of errors) counts.set(key(error), (counts.get(key(error)) ?? 0) + 1);
  return uniqueBy(errors, key).sort((a, b) => (counts.get(key(b)) ?? 0) - (counts.get(key(a)) ?? 0));
}

/** Up to MAX_ERRORS in total, half from the last lesson and half from the app, the rest from whichever has more. */
export function splitErrorBudget(lessonCount: number, appCount: number, max = MAX_ERRORS): [number, number] {
  const half = Math.floor(max / 2);
  let lesson = Math.min(lessonCount, half);
  let app = Math.min(appCount, max - lesson);
  lesson = Math.min(lessonCount, max - app);
  app = Math.min(appCount, max - lesson);
  return [lesson, app];
}

/**
 * Normalises a raw brief for the writer: validates it, keeps only the first name, scrubs contacts and
 * surnames from every free text, dedupes and limits errors (max 12), known items and candidate words.
 */
export function buildBrief(input: PrepareBriefInput): PrepareBrief {
  const raw = prepareBrief.parse(input);
  const firstName = raw.student.firstName.trim().split(/\s+/)[0];
  const scrub = (text: string) => scrubText(text, firstName);
  const lessonErrors = uniqueBy(
    (raw.digest?.errors ?? []).map((error): BriefError => ({ wrong: scrub(error.wrong), right: scrub(error.right), ...(error.note ? { note: scrub(error.note) } : {}) })),
    (error) => `${normalizeAnswer(error.wrong)}|${normalizeAnswer(error.right)}`,
  );
  const appErrors = rankAppErrors(raw.appErrors.map((error) => ({ ...error, prompt: scrub(error.prompt), answer: scrub(error.answer), rule: error.rule ? scrub(error.rule) : undefined })));
  const [lessonBudget, appBudget] = splitErrorBudget(lessonErrors.length, appErrors.length);
  const known = uniqueText(raw.knownItems).slice(0, MAX_KNOWN);
  const knownSet = new Set(known.map((word) => word.toLowerCase()));

  return {
    ...raw,
    student: { ...raw.student, firstName },
    programStep: raw.programStep && {
      ...raw.programStep,
      title: scrub(raw.programStep.title),
      grammar: scrub(raw.programStep.grammar),
      theme: scrub(raw.programStep.theme),
      output: scrub(raw.programStep.output),
      notes: scrub(raw.programStep.notes),
    },
    nextPlanned: scrub(raw.nextPlanned),
    digest: raw.digest && {
      covered: uniqueText(raw.digest.covered).map(scrub),
      errors: lessonErrors.slice(0, lessonBudget),
      unfinished: uniqueText(raw.digest.unfinished).map(scrub),
      homeworkSaid: uniqueText(raw.digest.homeworkSaid).map(scrub),
      nextPlanned: scrub(raw.digest.nextPlanned),
    },
    appErrors: appErrors.slice(0, appBudget),
    knownItems: known,
    candidateWords: uniqueBy(raw.candidateWords, (word) => word.en.toLowerCase().trim())
      .filter((word) => !knownSet.has(word.en.toLowerCase().trim()))
      .slice(0, MAX_CANDIDATES),
    profile: raw.profile === null ? null : scrubDeep(raw.profile, firstName),
  };
}

let cefrj: CefrEntry[] | null = null;

/** n words at exactly `level` for the theme (CEFR-J tags), minus the student's known items. */
export function candidateWords(theme: string, level: CefrLevel, n: number, known: readonly string[] = [], entries?: readonly CefrEntry[]): CandidateWord[] {
  const source = entries ?? (cefrj ??= loadCefrj());
  return pickCandidates(source, theme, level, n, known).map((entry) => ({ en: entry.headword, level: entry.level, ...(entry.pos ? { pos: entry.pos } : {}) }));
}
