import Link from "next/link";
import { TEST_HREF } from "@/features/landing/site";

type Mistake = { context: string; wrong: string; right: string; text: string };

/** Sample "wrong → right" cards in the tone of the reels: "we all do it", the grammar term last. */
const MISTAKES: Mistake[] = [
  {
    context: "W pracy",
    wrong: "I'm agree",
    right: "I agree",
    text: "„I'm agree” brzmi logicznie. I właśnie dlatego mówi tak pół Polski. „Agree” to już czasownik, tak jak „zgadzam się”, więc mówisz po prostu: I agree.",
  },
  {
    context: "W szkole",
    wrong: "I have 13 years",
    right: "I'm 13",
    text: "Po polsku wiek się „ma”, po angielsku się nim „jest”. Stąd I'm 13 albo I'm 13 years old, nigdy „I have”.",
  },
  {
    context: "Na wakacjach",
    wrong: "We are here since Monday",
    right: "We've been here since Monday",
    text: "„Jesteśmy tu od poniedziałku” aż prosi się o „are”. Ale coś, co trwa od jakiegoś momentu do teraz, angielski mówi inaczej: we've been (present perfect).",
  },
];

export function Mistakes() {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="section-title text-h2">Najczęstsze błędy Polaków</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {MISTAKES.map((mistake) => (
          <li key={mistake.wrong} className="flex flex-col gap-3 rounded-lg border-[1.5px] border-line bg-surface p-5">
            <span className="label-mono">{mistake.context}</span>
            <p lang="en" className="correction flex flex-col gap-1 font-display text-h3 font-bold">
              <del>{mistake.wrong}</del>
              <strong className="self-start">{mistake.right}</strong>
            </p>
            <p className="text-small text-ink-2 text-pretty">{mistake.text}</p>
          </li>
        ))}
      </ul>
      <p className="text-ink-2">
        Ciekawe, które z tych pułapek dotyczą Ciebie?{" "}
        <Link href={TEST_HREF} className="font-semibold text-accent underline underline-offset-4">
          Sprawdź w teście
        </Link>
        .
      </p>
    </section>
  );
}
