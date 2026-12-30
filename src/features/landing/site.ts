/**
 * Everything the public pages say about the lessons, in one place. Empty strings hide
 * the matching element (Cal.com button, analytics) until the value is filled in.
 */
export const site = {
  url: "https://angielskizpiotrem.online",
  teacherName: "Piotr Romańczuk",
  email: "p.romanczuk@gmail.com",
  phoneDisplay: "513 602 768",
  phoneHref: "tel:+48513602768",
  homepage: "https://romanczuk.online",
  guitarSite: "https://gitarawarszawa.pl",
  price: "80",
  lessonMinutes: "60",
  platform: "Microsoft Teams",
  grades: "klasy 4–8",
  /** Genitive form for "dla uczniów …". */
  gradesGenitive: "klas 4–8",
  payment: "BLIK lub przelew",
  cancelHours: "12",
  teflYear: "2020",
  /** Cal.com event (e.g. "romanczukpiotr/angielski"); empty = only the inquiry form. */
  calLink: "",
  /** Brand handle shown on reels and slides. */
  handle: "@angielskizpiotrem",
} as const;

/** Profile links; an empty URL hides that network (accounts start with the SM launch). */
export const SOCIAL = [
  { name: "TikTok", href: "" },
  { name: "Instagram", href: "" },
  { name: "Facebook", href: "" },
] as const;

export const CONTACT_MAIL = `mailto:${site.email}?subject=${encodeURIComponent("Korepetycje z angielskiego")}`;
export const LESSONS_HREF = "/lekcje";
/** Inquiry form for 1:1 lessons. */
export const SIGNUP_HREF = `${LESSONS_HREF}#zapis`;
export const TEST_HREF = "/test-poziomu";

export type NavItem = { href: string; label: string };
export type Cta = { href: string; label: string };

/** Public pages: free materials first; 1:1 lessons are one link at the end. */
export const NAV: NavItem[] = [
  { href: TEST_HREF, label: "Test poziomu" },
  { href: "/#gry", label: "Gry" },
  { href: "/czasowniki-nieregularne", label: "Czasowniki" },
  { href: "/#sciaga", label: "Ściąga mailem" },
];

/** Sections of /lekcje, the page about paid 1:1 lessons. */
export const LESSONS_NAV: NavItem[] = [
  { href: `${LESSONS_HREF}#dla-kogo`, label: "Dla kogo" },
  { href: `${LESSONS_HREF}#jak-to-dziala`, label: "Jak to działa" },
  { href: `${LESSONS_HREF}#cennik`, label: "Cennik" },
  { href: `${LESSONS_HREF}#o-mnie`, label: "O mnie" },
  { href: `${LESSONS_HREF}#faq`, label: "FAQ" },
];

export const TEST_CTA: Cta = { href: TEST_HREF, label: "Sprawdź poziom" };
export const SIGNUP_CTA: Cta = { href: SIGNUP_HREF, label: "Zapisz się" };
