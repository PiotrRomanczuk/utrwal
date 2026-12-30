import { editDistance, isNearMiss, normalizeAnswer } from "./answers";
import { classifyLetterMistake, letterMistakeText } from "./letter-mistake";

/** `removed` is only in the student's answer, `added` only in the correct one. */
export type DiffStatus = "same" | "removed" | "added";
export type DiffSegment = { text: string; status: DiffStatus };
export type AnswerDiff = { unit: "char" | "word"; segments: DiffSegment[] };

type Token = { text: string; key: string };
type Op = { status: DiffStatus; token: Token };
type Hunk = { removed: Token[]; added: Token[] };

function charTokens(text: string): Token[] {
  return [...text.trim()].map((char) => ({ text: char, key: char.toLowerCase() }));
}

function wordTokens(text: string): Token[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({ text: word, key: normalizeAnswer(word) || word }));
}

/** Longest-common-subsequence diff; shared tokens take the correct answer's spelling. */
function diffTokens(given: Token[], correct: Token[]): Op[] {
  const rows = given.length;
  const cols = correct.length;
  const lcs = Array.from({ length: rows + 1 }, () => new Array<number>(cols + 1).fill(0));
  for (let i = rows - 1; i >= 0; i -= 1) {
    for (let j = cols - 1; j >= 0; j -= 1) {
      lcs[i][j] = given[i].key === correct[j].key ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < rows || j < cols) {
    if (i < rows && j < cols && given[i].key === correct[j].key) {
      ops.push({ status: "same", token: correct[j] });
      i += 1;
      j += 1;
    } else if (j >= cols || (i < rows && lcs[i + 1][j] >= lcs[i][j + 1])) {
      ops.push({ status: "removed", token: given[i] });
      i += 1;
    } else {
      ops.push({ status: "added", token: correct[j] });
      j += 1;
    }
  }
  return ops;
}

function isSentence(correct: string): boolean {
  return /\s/.test(correct.trim());
}

/** Marks what differs: letter by letter for one word, word by word for a phrase or sentence. */
export function diffAnswer(given: string, correct: string): AnswerDiff {
  const unit = isSentence(correct) ? "word" : "char";
  const tokenize = unit === "word" ? wordTokens : charTokens;
  // Two unrelated words share a few letters by accident; marking those would look like a hint.
  if (unit === "char" && editDistance(normalizeAnswer(given), normalizeAnswer(correct)) > Math.max(given.trim().length, correct.trim().length) / 2) {
    return { unit, segments: [{ text: given.trim(), status: "removed" }, { text: correct.trim(), status: "added" }] };
  }
  const glue = unit === "word" ? " " : "";
  const segments: DiffSegment[] = [];
  for (const { status, token } of diffTokens(tokenize(given), tokenize(correct))) {
    const last = segments.at(-1);
    if (last?.status === status) last.text += glue + token.text;
    else segments.push({ status, text: token.text });
  }
  return { unit, segments };
}

function wordHunks(given: string, correct: string): Hunk[] {
  const hunks: Hunk[] = [];
  let open: Hunk | null = null;
  for (const { status, token } of diffTokens(wordTokens(given), wordTokens(correct))) {
    if (status === "same") {
      open = null;
      continue;
    }
    if (!open) hunks.push((open = { removed: [], added: [] }));
    open[status].push(token);
  }
  return hunks;
}

const quote = (tokens: Token[]) => `„${tokens.map((token) => token.text.replace(/[.,!?;:"]+$/, "")).join(" ")}”`;

const MAX_HUNK_WORDS = 3;

function describeHunk({ removed, added }: Hunk): string | null {
  if (removed.length === 1 && added.length === 1) {
    const mistake = classifyLetterMistake(removed[0].key, added[0].key);
    if (mistake) {
      const text = letterMistakeText(mistake);
      return `W słowie ${quote(added)}: ${text[0].toLowerCase()}${text.slice(1)}`;
    }
  }
  // Whole-sentence rewrites are shown by the highlighted comparison alone.
  if (Math.max(removed.length, added.length) > MAX_HUNK_WORDS) return null;
  if (!removed.length) return `Brakuje ${added.length === 1 ? "słowa" : "słów"} ${quote(added)}.`;
  if (!added.length) return `${removed.length === 1 ? "Niepotrzebne słowo" : "Niepotrzebne słowa"} ${quote(removed)}.`;
  return `Zamiast ${quote(removed)} powinno być ${quote(added)}.`;
}

/** One Polish sentence naming the mistake, or null when there is nothing simple to say. */
export function describeMistake(given: string, correct: string): string | null {
  if (!given.trim() || normalizeAnswer(given) === normalizeAnswer(correct)) return null;
  if (!isSentence(correct)) {
    const mistake = classifyLetterMistake(given.trim().toLowerCase(), correct.trim().toLowerCase());
    return mistake ? letterMistakeText(mistake) : null;
  }
  const hunks = wordHunks(given, correct);
  if (hunks.length === 1) return describeHunk(hunks[0]);
  return hunks.length > 1 ? "Różnice są w kilku miejscach: porównaj zaznaczone słowa." : null;
}

/** How many words a sentence needs changed to become the other one. */
export function countWordChanges(from: string, to: string): number {
  return wordHunks(from, to).reduce((sum, hunk) => sum + Math.max(hunk.removed.length, hunk.added.length), 0);
}

/** The accepted answer the student was closest to, for a fair comparison. */
export function closestAnswer(given: string, accepted: readonly string[]): string {
  const normalized = normalizeAnswer(given);
  return accepted.reduce((best, answer) =>
    editDistance(normalized, normalizeAnswer(answer)) < editDistance(normalized, normalizeAnswer(best)) ? answer : best,
  );
}

/** The canonical (first) answer, unless the student's typo points at a specific alternative. */
export function preferredAnswer(given: string, accepted: readonly string[]): string {
  const [canonical, ...alternatives] = accepted;
  if (isNearMiss(given, [canonical])) return canonical;
  return alternatives.find((answer) => isNearMiss(given, [answer])) ?? canonical;
}
