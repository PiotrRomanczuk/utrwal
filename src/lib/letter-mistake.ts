/** One typo inside a single word, named so a student can see what to fix. */
export type LetterMistake =
  | { kind: "double-ed"; letter: string }
  | { kind: "missing-double"; letter: string }
  | { kind: "extra-double"; letter: string }
  | { kind: "missing"; letter: string }
  | { kind: "extra"; letter: string }
  | { kind: "swapped"; given: string; correct: string }
  | { kind: "wrong"; given: string; correct: string };

const DOUBLED_BEFORE_ED = /([b-df-hj-np-tv-z])\1ed$/;

function firstDifference(a: string, b: string): number {
  let index = 0;
  while (index < a.length && a[index] === b[index]) index += 1;
  return index;
}

function isLetter(char: string | undefined): boolean {
  return char !== undefined && /\p{L}/u.test(char);
}

/** The letter at `index` of `word` is one of a doubled pair. */
function isDoubled(word: string, index: number): boolean {
  return isLetter(word[index]) && (word[index] === word[index - 1] || word[index] === word[index + 1]);
}

/** "deterd" for "deterred": the stem is there, the doubled consonant before -ed is not. */
function doubleBeforeEd(given: string, correct: string): LetterMistake | null {
  const match = correct.match(DOUBLED_BEFORE_ED);
  if (!match) return null;
  const letter = match[1];
  const stem = correct.slice(0, -3);
  const isStemTyped = given.length > stem.length && given.startsWith(stem);
  return isStemTyped && !given.startsWith(stem + letter) ? { kind: "double-ed", letter } : null;
}

function missingLetter(given: string, correct: string): LetterMistake | null {
  const index = firstDifference(given, correct);
  if (correct.slice(0, index) + correct.slice(index + 1) !== given) return null;
  const letter = correct[index];
  return isDoubled(correct, index) ? { kind: "missing-double", letter } : { kind: "missing", letter };
}

function extraLetter(given: string, correct: string): LetterMistake | null {
  const index = firstDifference(given, correct);
  if (given.slice(0, index) + given.slice(index + 1) !== correct) return null;
  const letter = given[index];
  return isDoubled(given, index) ? { kind: "extra-double", letter } : { kind: "extra", letter };
}

function sameLength(given: string, correct: string): LetterMistake | null {
  const differing = [...correct].flatMap((char, index) => (char === given[index] ? [] : [index]));
  if (differing.length === 1) {
    const [index] = differing;
    return { kind: "wrong", given: given[index], correct: correct[index] };
  }
  const [first, second] = differing;
  const isSwap =
    differing.length === 2 && second === first + 1 && given[first] === correct[second] && given[second] === correct[first];
  return isSwap ? { kind: "swapped", given: given.slice(first, first + 2), correct: correct.slice(first, first + 2) } : null;
}

/** Recognises one common typo between two lower-cased words; null when they differ more than that. */
export function classifyLetterMistake(given: string, correct: string): LetterMistake | null {
  if (!given || given === correct) return null;
  const rule = doubleBeforeEd(given, correct);
  if (rule) return rule;
  if (given.length === correct.length - 1) return missingLetter(given, correct);
  if (given.length === correct.length + 1) return extraLetter(given, correct);
  if (given.length === correct.length) return sameLength(given, correct);
  return null;
}

export function letterMistakeText(mistake: LetterMistake): string {
  switch (mistake.kind) {
    case "double-ed":
      return `Podwójne ${mistake.letter}: krótka akcentowana sylaba na końcu, więc przed -ed podwajamy spółgłoskę.`;
    case "missing-double":
      return `Podwójne ${mistake.letter}: w tym słowie piszemy ${mistake.letter}${mistake.letter}.`;
    case "extra-double":
      return `Pojedyncze ${mistake.letter}: w tym słowie piszemy jedno ${mistake.letter}.`;
    case "missing":
      return `Brakuje litery ${mistake.letter}.`;
    case "extra":
      return `Jedna litera za dużo (${mistake.letter}).`;
    case "swapped":
      return `Zamienione litery: ${mistake.given} zamiast ${mistake.correct}.`;
    case "wrong":
      return `Zła litera: ${mistake.given} zamiast ${mistake.correct}.`;
  }
}
