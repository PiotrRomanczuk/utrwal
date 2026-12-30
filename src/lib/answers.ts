const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bwon't\b/g, "will not"],
  [/\bcan't\b/g, "cannot"],
  [/\bshan't\b/g, "shall not"],
  [/n't\b/g, " not"],
  [/\bi'm\b/g, "i am"],
  [/'re\b/g, " are"],
  [/'ve\b/g, " have"],
  [/'ll\b/g, " will"],
];

/** Lowercases, unifies apostrophes, expands contractions and drops punctuation noise. */
export function normalizeAnswer(raw: string): string {
  let text = raw
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  for (const [pattern, replacement] of CONTRACTIONS) {
    text = text.replace(pattern, replacement);
  }
  return text
    .replace(/[.,!?;:"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isAnswerCorrect(given: string, accepted: readonly string[]): boolean {
  const normalized = normalizeAnswer(given);
  if (!normalized) return false;
  return accepted.some((answer) => normalizeAnswer(answer) === normalized);
}

/** A verb form may list alternatives, e.g. "was/were" or "got/gotten". */
export function isVerbFormCorrect(given: string, expected: string): boolean {
  const normalized = normalizeAnswer(given);
  if (!normalized) return false;
  const alternatives = expected.split("/").map(normalizeAnswer);
  return alternatives.includes(normalized) || normalizeAnswer(expected) === normalized;
}

export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/** A wrong answer that is only a typo away: one letter for short answers, two for longer ones. */
export function isNearMiss(given: string, accepted: readonly string[]): boolean {
  const normalized = normalizeAnswer(given);
  if (!normalized) return false;
  return accepted.some((answer) => {
    const target = normalizeAnswer(answer);
    const distance = editDistance(normalized, target);
    return distance > 0 && distance <= (target.length > 5 ? 2 : 1);
  });
}
