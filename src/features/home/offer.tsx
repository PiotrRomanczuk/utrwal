import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GAMES } from "@/features/games/catalog";
import { TEST_HREF } from "@/features/landing/site";

const CARDS = [
  { tag: "3 minuty", title: "Test poziomu", text: "Wynik od A1 do C1 i lista pytań do powtórki. Bez logowania.", href: TEST_HREF, cta: "Zrób test" },
  {
    tag: `${GAMES.length} gier`,
    title: "Gry ze słówkami",
    text: "Fiszki, memory, quiz, dyktando i inne na przykładowych lekcjach. Nic się nie zapisuje.",
    href: "/#gry",
    cta: "Zobacz gry",
  },
  {
    tag: "Tabela + trener",
    title: "Czasowniki nieregularne",
    text: "Trzy formy z tłumaczeniem i szybka runda sprawdzająca. Przyda się przed sprawdzianem.",
    href: "/czasowniki-nieregularne",
    cta: "Otwórz",
  },
] as const;

/** Everything free on the site, one card each. */
export function Offer() {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="section-title text-h2">Co tu znajdziesz</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {CARDS.map((card) => (
          <li key={card.title}>
            <Link href={card.href} className="group flex h-full flex-col gap-2 rounded-lg border-[1.5px] border-line bg-surface p-5 hover:border-ink">
              <span className="label-mono">{card.tag}</span>
              <span className="font-display text-h3 font-bold">{card.title}</span>
              <span className="text-small text-ink-2">{card.text}</span>
              <span className="mt-auto flex items-center gap-1.5 pt-2 font-semibold text-accent">
                {card.cta} <ArrowRight size={16} aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
