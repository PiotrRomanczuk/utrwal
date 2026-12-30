import { site } from "./site";

export type FaqItem = { q: string; a: string };
export type Review = { name: string; role: string; text: string };

const { price, lessonMinutes, platform, payment, cancelHours, grades } = site;

export const AUDIENCE = [
  {
    tag: "Na bieżąco",
    title: "Szkoła bez zaległości",
    text: "Gramatyka i słówka z bieżącego działu, przygotowanie do kartkówki i sprawdzianu. Uczeń przychodzi z tym, czego nie rozumie, a wychodzi z notatką.",
  },
  {
    tag: "Klasa 7–8",
    title: "Egzamin ósmoklasisty",
    text: "Typy zadań z arkuszy CKE, krótkie teksty pisane i słuchanie. Plan na cały rok, a nie ostatnie dwa miesiące przed majem.",
  },
  {
    tag: "Dla ambitnych",
    title: "Konkursy kuratoryjne",
    text: "Zakres wykraczający poza podręcznik: trudniejsza gramatyka, idiomy, słowotwórstwo i praca na arkuszach z poprzednich lat.",
  },
] as const;

export const FAQ: FaqItem[] = [
  {
    q: "Ile kosztuje lekcja?",
    a: `${price} zł za ${lessonMinutes} minut. Płatność: ${payment}.`,
  },
  {
    q: "Jak wygląda pierwsza lekcja?",
    a: "To normalna lekcja. Sprawdzam poziom, pytam, co dzieje się teraz w szkole i jaki jest cel (oceny, egzamin, konkurs), i od razu zaczynamy pracę. Po lekcji uczeń dostaje pierwszą notatkę i link do ćwiczeń.",
  },
  {
    q: "Na jakiej platformie są zajęcia?",
    a: `Na ${platform}. Wystarczy komputer z kamerą i mikrofonem. Konto szkolne zwykle działa od razu.`,
  },
  {
    q: "Dla kogo są lekcje?",
    a: `Dla uczniów szkoły podstawowej (${grades}): na bieżąco ze szkołą, przed egzaminem ósmoklasisty i przed konkursami.`,
  },
  {
    q: "Czy rodzic widzi, co dzieje się na lekcjach?",
    a: "Tak. Po każdej lekcji na stronie ucznia jest notatka: co robiliśmy, nowe słówka, poprawione błędy i zadanie domowe. Link do strony dostaje też rodzic.",
  },
  {
    q: "Co jeśli trzeba odwołać lekcję?",
    a: `Lekcję odwołaną najpóźniej ${cancelHours} h przed terminem przekładamy bez opłat.`,
  },
  {
    q: "Jak często warto mieć zajęcia?",
    a: "Najczęściej raz w tygodniu, w stałym terminie. Przed egzaminem albo konkursem można dołożyć drugą lekcję.",
  },
];

/** Parents' words, first name only and with their consent. An empty list hides the section. */
export const REVIEWS: Review[] = [];
