/** Polish plural: plural(5, ["słówko", "słówka", "słówek"]) → "5 słówek". */
export function plural(count: number, forms: readonly [one: string, few: string, many: string]): string {
  const lastTwo = Math.abs(count) % 100;
  const last = lastTwo % 10;
  let form = forms[2];
  if (count === 1) form = forms[0];
  else if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) form = forms[1];
  return `${count} ${form}`;
}

export const WORDS = ["słówko", "słówka", "słówek"] as const;
export const PHRASES = ["wyrażenie", "wyrażenia", "wyrażeń"] as const;
export const EXERCISES = ["ćwiczenie", "ćwiczenia", "ćwiczeń"] as const;
export const CORRECTIONS = ["poprawka", "poprawki", "poprawek"] as const;
export const DAYS = ["dzień", "dni", "dni"] as const;
export const LETTERS = ["litera", "litery", "liter"] as const;
export const ANSWERS = ["odpowiedź", "odpowiedzi", "odpowiedzi"] as const;
