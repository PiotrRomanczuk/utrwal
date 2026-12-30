import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { QUESTIONS } from "@/features/placement/bank";
import { TEST_HREF } from "@/features/landing/site";
import { QuestionPreview } from "./question-preview";

/** First screen: what this is, and the test as the one obvious next step. */
export function HomeHero() {
  return (
    <section className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col gap-5">
        <span className="label-mono">Darmowy test · gry · ściągi</span>
        <h1 className="font-display text-display font-extrabold tracking-tight text-balance">
          Błędy, które robi każdy Polak. Poprawka w <mark>15 sekund</mark>.
        </h1>
        <p className="text-ink-2 text-pretty">
          Na spotkaniu, na lekcji albo na wakacjach: angielski bez wkuwania regułek. Zacznij od sprawdzenia, gdzie
          jesteś, a potem ćwicz to, co faktycznie sprawia trudność.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link className={buttonClass("primary", "student")} href={TEST_HREF}>
            Sprawdź swój poziom · 3 min
          </Link>
          <Link className={buttonClass("secondary", "student")} href="/czasowniki-nieregularne">
            Zagraj w czasowniki
          </Link>
        </div>
        <p className="text-small text-ink-2">
          Najwyżej {QUESTIONS.length} pytań, wynik od A1 do C1 od razu. Bez logowania i bez zapisywania wyniku.
        </p>
      </div>
      <QuestionPreview />
    </section>
  );
}
