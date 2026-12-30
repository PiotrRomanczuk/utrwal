import { AUDIENCE } from "./content";
import { site } from "./site";

const INCLUDED = [
  "60 minut pracy 1:1 na Teams",
  "notatka po lekcji: słówka, poprawki, zadanie domowe",
  "gry do powtórki ze słówek z lekcji",
  "raport dla rodzica o postępach na życzenie",
];

export function Audience() {
  return (
    <section id="dla-kogo" className="flex scroll-mt-24 flex-col gap-5">
      <h2 className="section-title text-h2">Dla kogo</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {AUDIENCE.map((item) => (
          <li key={item.title} className="flex flex-col gap-2 rounded-lg border-[1.5px] border-line bg-surface p-5">
            <span className="label-mono">{item.tag}</span>
            <span className="font-display text-h3 font-bold">{item.title}</span>
            <span className="text-small text-ink-2">{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="cennik" className="flex scroll-mt-24 flex-col gap-5">
      <h2 className="section-title text-h2">Cennik</h2>
      <div className="grid gap-6 rounded-lg border-[1.5px] border-ink bg-surface p-6 md:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col gap-1">
          <span className="label-mono">Lekcja indywidualna</span>
          <span className="font-display text-display font-extrabold">{site.price} zł</span>
          <span className="text-ink-2">za {site.lessonMinutes} minut</span>
        </div>
        <div className="flex flex-col gap-3">
          <span className="font-semibold">W cenie:</span>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-ink-2">
            {INCLUDED.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <span className="text-small text-ink-2">
            Płatność: {site.payment}. Lekcję odwołaną najpóźniej {site.cancelHours} h przed terminem przekładamy bez
            opłat.
          </span>
        </div>
      </div>
    </section>
  );
}
