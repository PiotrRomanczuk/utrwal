const wordCount = (answer: string) => answer.trim().split(/\s+/).filter(Boolean).length;

/** Heading and helper for a gap item; says how many words are missing when the answer is a phrase. */
export function gapCopy(answers: readonly string[]): { heading: string; help: string } {
  const counts = answers.map(wordCount);
  if (new Set(counts).size > 1) {
    return { heading: "Wpisz brakujący fragment", help: "Wpisz brakujący fragment, bez reszty zdania." };
  }
  if (counts[0] > 1) {
    return { heading: "Wpisz brakujące słowa", help: `Wpisz brakujące słowa (${counts[0]}), bez reszty zdania.` };
  }
  return { heading: "Wpisz brakujące słowo", help: "Wpisz tylko brakujące słowo, bez reszty zdania." };
}
