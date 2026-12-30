import type { PlacementLevel } from "./levels";

/** What each level means for a Polish school student, in one sentence (CEFR descriptors, simplified). */
export const LEVEL_COPY: Record<PlacementLevel, { name: string; text: string }> = {
  A1: {
    name: "początkujący",
    text: "Przedstawisz się, powiesz, skąd jesteś, opowiesz o rodzinie i swoim pokoju prostymi zdaniami.",
  },
  A2: {
    name: "podstawowy",
    text: "Radzisz sobie w codziennych sytuacjach i opowiesz, co robiłeś wczoraj. To poziom egzaminu ósmoklasisty.",
  },
  B1: {
    name: "średnio zaawansowany",
    text: "Opowiesz o doświadczeniach i planach, rozumiesz główne myśli tekstu. To poziom matury podstawowej.",
  },
  B2: {
    name: "wyższy średni",
    text: "Swobodnie rozmawiasz na znane tematy i rozumiesz dłuższe teksty. To poziom matury rozszerzonej.",
  },
  C1: {
    name: "zaawansowany",
    text: "Mówisz płynnie i precyzyjnie, rozumiesz trudne teksty i ukryte znaczenia.",
  },
};

export const BEGINNER = {
  name: "dopiero zaczynasz",
  text: "Zaczniemy od podstaw: przywitanie, liczby, rodzina. Pierwsze tematy z programu A1 są właśnie na taki start.",
};
