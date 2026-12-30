import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { DEMO_HREF } from "@/lib/demo";
import { SIGNUP_HREF, site } from "./site";

const FACTS = [
  { value: `${site.price} zł`, caption: `za ${site.lessonMinutes} minut` },
  { value: "4–8", caption: "klasy podstawówki" },
  { value: "1:1", caption: `online, ${site.platform}` },
];

export function Hero() {
  return (
    <section className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      <div className="flex flex-col gap-5">
        <span className="label-mono">Korepetycje z angielskiego · online · szkoła podstawowa</span>
        <h1 className="font-display text-display font-extrabold tracking-tight text-balance">
          Angielski, który zostaje w głowie <mark>po lekcji</mark>.
        </h1>
        <p className="text-ink-2 text-pretty">
          Lekcje 1:1 online dla uczniów {site.gradesGenitive}: na bieżąco ze szkołą, przed egzaminem ósmoklasisty i przed
          konkursami. Po każdej lekcji uczeń i rodzic dostają notatkę, a słówka z zajęć trafiają do krótkich gier.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link className={buttonClass("primary", "student")} href={SIGNUP_HREF}>
            Zapisz się na pierwszą lekcję
          </Link>
          <Link className={buttonClass("secondary", "student")} href={DEMO_HREF}>
            Zobacz konto pokazowe →
          </Link>
        </div>
        <p className="text-small text-ink-2">
          Wolisz zadzwonić?{" "}
          <a className="font-semibold text-ink underline underline-offset-4" href={site.phoneHref}>
            {site.phoneDisplay}
          </a>
        </p>
        <dl className="grid grid-cols-3 border-t-2 border-ink">
          {FACTS.map((fact, index) => (
            <div key={fact.caption} className={`flex flex-col pt-3 ${index > 0 ? "border-l border-line pl-4" : "pr-4"}`}>
              <dt className="order-2 text-small text-ink-2">{fact.caption}</dt>
              <dd className="font-display text-h1 font-extrabold">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <NotePreview />
    </section>
  );
}

/** Illustrative lesson note — sample content, not a real student's. */
function NotePreview() {
  return (
    <div aria-hidden className="relative rotate-[0.6deg]">
      <div className="absolute inset-0 translate-x-2 translate-y-2 rounded-lg border-[1.5px] border-line bg-sunken" />
      <div className="relative flex flex-col gap-4 rounded-lg border-[1.5px] border-line-strong bg-surface py-5 pr-5 pl-9">
        <div className="absolute top-0 bottom-0 left-6 w-px bg-margin" />
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-display text-h3 font-bold">Notatka z lekcji</span>
          <span className="label-mono">środa</span>
        </div>
        <div className="flex flex-col gap-1.5 text-small">
          <span className="label-mono">Nowe słówka</span>
          <span>
            <mark>wearable</mark> — urządzenie do noszenia
          </span>
          <span>
            <mark>to keep track of</mark> — śledzić, pilnować
          </span>
        </div>
        <div className="correction flex flex-col gap-1.5 text-small">
          <span className="label-mono">Poprawki</span>
          <span>
            I <del>have went</del> <strong>went</strong> there yesterday.
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {["Fiszki", "Quiz", "Memory"].map((game) => (
            <span key={game} className="rounded-sm bg-accent-soft px-2 py-1 text-label font-semibold text-accent">
              {game}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
