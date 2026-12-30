export const GAME_SLUGS = ["fiszki", "quiz", "dopasowywanie", "memory", "luki", "pisownia", "dyktando", "czasowniki", "prawda-falsz", "ukladanka", "transformacje", "sortowanie", "kolejnosc"] as const;

export type GameSlug = (typeof GAME_SLUGS)[number];

export type GameInfo = {
  slug: GameSlug;
  name: string;
  description: string;
  /** What the game needs to be playable. */
  source: "items" | "exercises" | "verbs" | "reading" | "sentences" | "transformations" | "sorting" | "ordering";
  minItems: number;
};

export const GAMES: readonly GameInfo[] = [
  { slug: "fiszki", name: "Fiszki", description: "Odwróć kartę i oceń, czy umiesz.", source: "items", minItems: 1 },
  { slug: "quiz", name: "Quiz", description: "Cztery odpowiedzi, jedna dobra.", source: "items", minItems: 4 },
  { slug: "dopasowywanie", name: "Dopasowywanie", description: "Połącz słowo z tłumaczeniem.", source: "items", minItems: 3 },
  { slug: "memory", name: "Memory", description: "Znajdź pary, zanim minie czas.", source: "items", minItems: 3 },
  { slug: "luki", name: "Luki i poprawianie błędów", description: "Uzupełnij zdanie albo je popraw.", source: "exercises", minItems: 1 },
  { slug: "pisownia", name: "Pisownia", description: "Ułóż słowo z rozsypanych liter.", source: "items", minItems: 1 },
  { slug: "dyktando", name: "Dyktando", description: "Posłuchaj i wpisz po angielsku.", source: "items", minItems: 1 },
  { slug: "czasowniki", name: "Czasowniki nieregularne", description: "buy – bought – bought", source: "verbs", minItems: 1 },
  { slug: "prawda-falsz", name: "Czytanie ze zrozumieniem", description: "Tekst i pytania: prawda/fałsz albo A–D.", source: "reading", minItems: 1 },
  { slug: "ukladanka", name: "Układanka zdań", description: "Ułóż zdanie z rozsypanych słów.", source: "sentences", minItems: 1 },
  { slug: "transformacje", name: "Transformacje na czas", description: "Zadanie 8 z matury: słowo klucz, najwyżej 5 słów, stoper.", source: "transformations", minItems: 1 },
  { slug: "sortowanie", name: "Sortowanie do grup", description: "Przeciągnij każdy kafelek do jego grupy.", source: "sorting", minItems: 1 },
  { slug: "kolejnosc", name: "Ułóż kolejność", description: "Ustaw kroki od pierwszego do ostatniego.", source: "ordering", minItems: 1 },
];

export function isGameSlug(value: string): value is GameSlug {
  return (GAME_SLUGS as readonly string[]).includes(value);
}

export function findGame(slug: GameSlug): GameInfo {
  const game = GAMES.find((entry) => entry.slug === slug);
  if (!game) throw new Error(`Unknown game: ${slug}`);
  return game;
}

export const ROUND_SIZE = 10;
