import { normalizeAnswer } from "@/lib/answers";
import type { RejectedAnswer } from "@/db/schema-matura";

export type Verdict = "ok" | "spelling" | "bad" | "over";
export type CheckableItem = { accepted: string[]; rejected: RejectedAnswer[]; rule: string; wordLimit: number | null };
/** An item that is only a list of accepted answers (no known mistakes, no word limit): what the games check against. */
export const plainItem = (accepted: string[]): CheckableItem => ({ accepted, rejected: [], rule: "", wordLimit: null });
/** `reason` is about this answer (a known mistake, the word limit); `rule` is the item's full explanation. */
export type CheckResult = { verdict: Verdict; reason: string; expected: string; rule: string };

// Grammar words must be right even for a dyslexic student: "had" for "have" is a grammar error, not a typo.
const FUNCTION_WORDS = new Set(
  ("a an the to of for in on at by with about from into over is are was were be been being am have has had do does did " +
    "will would can could shall should may might must not no you he she it we they i me him her us them his my your " +
    "their our its that than then if as so or and but").split(" "),
);

/** CKE counts words separated by spaces; contractions and hyphenated words are one word. */
export function countWords(raw: string): number {
  const trimmed = raw.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/** Optimal string alignment distance: a swap of two neighbouring letters ("lfet") costs 1. */
export function osaDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

function isTypoOf(given: string, target: string): boolean {
  if (given === target) return true;
  if (FUNCTION_WORDS.has(given)) return false;
  const allowed = target.length >= 7 ? 2 : 1;
  return osaDistance(given, target) <= allowed;
}

/** Every word matches the accepted answer or is a spelling slip of it (CKE: dyslexia marking). */
export function isSpellingOnly(given: string, target: string): boolean {
  const a = given.split(" ");
  const b = target.split(" ");
  if (a.length !== b.length || given === target) return false;
  return a.every((word, index) => isTypoOf(word, b[index]));
}

const isSpellingReason = (reason: string) => /^pisownia/i.test(reason);

export function checkAnswer(item: CheckableItem, raw: string, hasDyslexia: boolean): CheckResult {
  const expected = item.accepted[0] ?? "";
  const rule = item.rule;
  const given = normalizeAnswer(raw);
  if (!given) return { verdict: "bad", reason: "Brak odpowiedzi.", expected, rule };

  const words = countWords(raw);
  if (item.wordLimit && words > item.wordLimit) {
    return { verdict: "over", reason: `Limit to ${item.wordLimit} wyrazów, a wpisano ${words}.`, expected, rule };
  }
  const accepted = item.accepted.map(normalizeAnswer);
  if (accepted.includes(given)) return { verdict: "ok", reason: item.rule, expected, rule };

  const rejected = item.rejected.find((entry) => normalizeAnswer(entry.answer) === given);
  if (rejected && !isSpellingReason(rejected.reason)) return { verdict: "bad", reason: rejected.reason, expected, rule };
  if (hasDyslexia && accepted.some((target) => isSpellingOnly(given, target))) {
    return { verdict: "spelling", reason: "Uznane: błąd tylko w pisowni, przy dysleksji CKE go nie liczy.", expected, rule };
  }
  return { verdict: "bad", reason: rejected?.reason ?? item.rule, expected, rule };
}

export const isPassing = (verdict: Verdict) => verdict === "ok" || verdict === "spelling";
