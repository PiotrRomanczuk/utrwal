import type { Metadata } from "next";

/** Shared preview for links on social media and in messengers (1200×630). */
export const OG_IMAGE = { url: "/images/og-angielski-z-piotrem.png", width: 1200, height: 630, alt: "Angielski z Piotrem" };

export type PublicPage = {
  path: string;
  /** ≤60 characters, or Google cuts it. */
  title: string;
  /** ≤155 characters, or Google cuts it. */
  description: string;
  ogTitle: string;
  ogDescription: string;
  /** Last real content change (ISO): Google reads only <lastmod>, so never the build date. Update it by hand. */
  updated: string;
  /** Name in the breadcrumb trail. */
  crumb: string;
};

/**
 * The public marketing pages: one list for metadata, the sitemap and the tracking allowlist
 * (a page missing here gets no GA4, Clarity or Cloudflare beacon).
 */
export const PUBLIC_PAGES = {
  home: {
    path: "/",
    title: "Angielski z Piotrem: błędy Polaków, test poziomu i gry",
    description:
      "Darmowy test poziomu angielskiego (3 minuty, A1–C1), gry ze słówkami i czasowniki nieregularne. Najczęstsze błędy Polaków z poprawką w 15 sekund.",
    ogTitle: "Angielski z Piotrem",
    ogDescription: "Błędy, które robi każdy Polak. Poprawka w 15 sekund. Sprawdź swój poziom w 3 minuty.",
    updated: "2026-10-30",
    crumb: "Strona główna",
  },
  test: {
    path: "/test-poziomu",
    title: "Test poziomu angielskiego online: darmowy, 3 minuty",
    description:
      "Sprawdź swój poziom angielskiego (A1–C1) w 3 minuty: najwyżej 15 pytań z gramatyki i słownictwa, wynik od razu, bez logowania.",
    ogTitle: "Test poziomu angielskiego online",
    ogDescription: "15 pytań, 3 minuty, wynik A1–C1 od razu, bez logowania.",
    updated: "2026-10-30",
    crumb: "Test poziomu",
  },
  verbs: {
    path: "/czasowniki-nieregularne",
    title: "Czasowniki nieregularne angielski: tabela i ćwiczenie",
    description:
      "Tabela czasowników nieregularnych (3 formy + tłumaczenie) i darmowe ćwiczenie online: wpisz II i III formę, sprawdź od razu. Bez logowania.",
    ogTitle: "Czasowniki nieregularne: tabela i ćwiczenie online",
    ogDescription: "3 formy czasowników nieregularnych i szybki test bez logowania.",
    updated: "2026-10-30",
    crumb: "Czasowniki nieregularne",
  },
  lessons: {
    path: "/lekcje",
    title: "Korepetycje z angielskiego online dla klas 4–8",
    description:
      "Lekcje angielskiego 1:1 online dla klas 4–8: szkoła, egzamin ósmoklasisty, konkursy. Po każdej lekcji notatka, nowe słówka i gry do powtórki.",
    ogTitle: "Korepetycje z angielskiego online · klasy 4–8",
    ogDescription: "Lekcje 1:1, a po każdej lekcji notatka i gry do powtórki słówek.",
    updated: "2026-10-30",
    crumb: "Lekcje indywidualne",
  },
  privacy: {
    path: "/polityka-prywatnosci",
    title: "Polityka prywatności · Angielski z Piotrem",
    description: "Jakie dane zapisuję, po co i jak długo, jakich plików cookies używa strona i jak wycofać zgodę na statystyki.",
    ogTitle: "Polityka prywatności",
    ogDescription: "Dane, pliki cookies i Twoje prawa.",
    updated: "2026-10-30",
    crumb: "Polityka prywatności",
  },
} as const satisfies Record<string, PublicPage>;

/** Full metadata of a public page; the root layout's default is noindex, so `index` is opted into here. */
export function publicMetadata(page: PublicPage): Metadata {
  return {
    title: { absolute: page.title },
    description: page.description,
    robots: { index: true, follow: true },
    alternates: { canonical: page.path },
    openGraph: {
      title: page.ogTitle,
      description: page.ogDescription,
      siteName: "Angielski z Piotrem",
      locale: "pl_PL",
      type: "website",
      url: page.path,
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title: page.ogTitle, description: page.ogDescription, images: [OG_IMAGE.url] },
  };
}
