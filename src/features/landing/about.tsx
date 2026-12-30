import Image from "next/image";
import portrait from "../../../public/images/piotr-romanczuk.jpg";

const FACTS = [
  { label: "Certyfikat", value: "TEFL · 2020" },
  { label: "Doświadczenie", value: "od 2020 roku" },
  { label: "Sukcesy", value: "laureaci konkursów" },
];

export function About() {
  return (
    <section id="o-mnie" className="flex scroll-mt-24 flex-col gap-5">
      <h2 className="section-title text-h2">O nauczycielu</h2>
      <div className="grid gap-6 md:grid-cols-[200px_1.4fr_1fr]">
        <Image
          src={portrait}
          alt="Piotr Romańczuk"
          sizes="(min-width: 768px) 200px, 60vw"
          placeholder="blur"
          className="w-48 rounded-lg border-[1.5px] border-line-strong md:w-full"
        />
        <div className="flex flex-col gap-3">
          <span className="font-display text-h3 font-bold">Piotr Romańczuk</span>
          <p className="text-ink-2 text-pretty">
            Uczę angielskiego. W 2020 roku ukończyłem kurs TEFL (Teaching English as a Foreign Language).
            Na lekcjach stawiam na mówienie i na to, co akurat jest potrzebne w szkole, na sprawdzianie albo
            na konkursie.
          </p>
          <p className="text-ink-2 text-pretty">
            Na co dzień jestem programistą, dlatego notatki i ćwiczenia działają w aplikacji, którą sam zbudowałem
            pod moich uczniów.
          </p>
        </div>
        <dl className="grid content-start gap-3">
          {FACTS.map((fact) => (
            <div
              key={fact.label}
              className="flex items-baseline justify-between gap-4 rounded-md border-[1.5px] border-line bg-surface px-4 py-3"
            >
              <dt className="label-mono">{fact.label}</dt>
              <dd className="font-display font-bold">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
