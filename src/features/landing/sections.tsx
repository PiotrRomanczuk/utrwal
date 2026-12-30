import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { GAMES } from "@/features/games/catalog";
import { DEMO_HREF } from "@/lib/demo";

const STEPS = [
  {
    title: "Lekcja online",
    text: "Raz w tygodniu, jeden na jeden. Rozmowa, gramatyka i materiały dobrane do poziomu i do tego, co akurat dzieje się w szkole.",
  },
  {
    title: "Notatka po lekcji",
    text: "Co robiliśmy, nowe słówka, poprawione błędy i zadanie na następny raz — w jednym miejscu, zawsze pod ręką.",
  },
  {
    title: "Powtórki w grach",
    text: "Słówka z lekcji trafiają do krótkich gier. Fiszki wracają częściej do słów, które jeszcze sprawiają trudność.",
  },
];

const PRIVACY = [
  "Uczeń jest zapisany tylko z imienia — bez nazwiska, maila i konta.",
  "Notatki otwiera osobisty link, który można w każdej chwili unieważnić.",
  "Strony uczniów nie są widoczne w wyszukiwarkach.",
  "Prywatne uwagi nauczyciela nigdy nie trafiają do widoku ucznia.",
];

export function HowItWorks() {
  return (
    <section id="jak-to-dziala" className="flex scroll-mt-24 flex-col gap-5">
      <h2 className="section-title text-h2">Jak to działa</h2>
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="flex flex-col gap-2 rounded-lg border-[1.5px] border-line bg-surface p-5">
            <span className="label-mono">Krok {index + 1}</span>
            <span className="font-display text-h3 font-bold">{step.title}</span>
            <span className="text-small text-ink-2">{step.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function DemoInvite() {
  return (
    <section className="flex flex-col items-start gap-4 rounded-lg border-[1.5px] border-ink bg-hl px-6 py-7 text-hl-ink md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-1.5">
        <span className="font-display text-h2 font-bold">Zobacz, jak to wygląda u ucznia</span>
        <span className="max-w-xl text-pretty">
          Konto pokazowe fikcyjnej uczennicy Zosi: dwie lekcje z notatkami, poprawkami, zadaniem domowym i wszystkie
          gry. Bez linku i bez logowania, nic się nie zapisuje.
        </span>
      </div>
      <Link className={buttonClass("primary", "student", "flex-none")} href={DEMO_HREF}>
        Otwórz konto pokazowe
      </Link>
    </section>
  );
}

export function PlacementInvite() {
  return (
    <section className="flex flex-col items-start gap-4 rounded-lg border-[1.5px] border-line bg-surface px-6 py-7 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-1.5">
        <span className="font-display text-h2 font-bold">Nie wiesz, od czego zacząć?</span>
        <span className="max-w-xl text-pretty text-ink-2">
          Darmowy test poziomu: najwyżej 15 pytań z gramatyki i słownictwa, około 3 minut, wynik od A1 do C1 od razu. Bez logowania.
        </span>
      </div>
      <Link className={buttonClass("secondary", "student", "flex-none")} href="/test-poziomu">
        Sprawdź poziom
      </Link>
    </section>
  );
}

type GamesListProps = { id?: string; title?: string; intro?: string };

/** Every game, each opening a round on the demo lessons. */
export function GamesList({
  id,
  title = `${GAMES.length} sposobów na powtórkę`,
  intro = "Kliknij grę, żeby zagrać na słówkach z przykładowych lekcji.",
}: GamesListProps) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-5">
      <h2 className="section-title text-h2">{title}</h2>
      <p className="-mt-1 text-ink-2">{intro}</p>
      <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {GAMES.map((game) => (
          <li key={game.slug}>
            <Link
              href={`${DEMO_HREF}/cwiczenia/${game.slug}`}
              className="group flex items-center justify-between gap-3 border-b border-line py-3"
            >
              <span className="flex flex-col">
                <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{game.name}</span>
                <span className="text-small text-ink-2">{game.description}</span>
              </span>
              <ArrowRight size={18} aria-hidden className="flex-none text-accent" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ForParents() {
  return (
    <section className="grid items-start gap-4 md:grid-cols-2">
      <div className="flex flex-col gap-2 rounded-lg border-[1.5px] border-dashed border-line-strong px-5 py-6">
        <span className="font-display text-h3 font-bold">Dla rodziców</span>
        <span className="text-ink-2">
          Po każdej lekcji widzisz, co robiliśmy na zajęciach: nowe słówka, błędy do poprawy i zadanie domowe. Na
          życzenie wysyłam krótki raport: ile dziecko ćwiczyło i co jeszcze sprawia trudność. Bez zakładania konta.
        </span>
      </div>
      <div className="flex flex-col gap-2 rounded-lg border-[1.5px] border-line bg-surface px-5 py-6">
        <span className="font-display text-h3 font-bold">Prywatność</span>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-small text-ink-2">
          {PRIVACY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
