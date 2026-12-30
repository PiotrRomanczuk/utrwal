import Image from "next/image";
import { SubscribeForm } from "@/features/subscribers/subscribe-form";
import { SOCIAL, TEST_HREF, site } from "@/features/landing/site";
import portrait from "../../../public/images/piotr-romanczuk.jpg";
import { ShareButton } from "./share-button";

/** Profile links once the accounts are live; until then just the handle to look for. */
export function SocialStrip() {
  const live = SOCIAL.filter((network) => network.href);
  return (
    <section className="flex flex-col gap-3 rounded-lg border-[1.5px] border-line bg-surface px-6 py-6">
      <span className="label-mono">Obserwuj · {site.handle}</span>
      <p className="font-display text-h3 font-bold text-balance">Jedna poprawka dziennie, na krótkim filmiku.</p>
      {live.length ? (
        <ul className="flex flex-wrap gap-2">
          {live.map((network) => (
            <li key={network.name}>
              <a href={network.href} rel="me noopener" target="_blank" className="inline-flex min-h-11 items-center rounded-md border-[1.5px] border-line-strong px-4 font-semibold">
                {network.name}
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-2">Wkrótce na TikToku, Instagramie i Facebooku. Szukaj {site.handle}.</p>
      )}
    </section>
  );
}

export function SubscribeSection() {
  return (
    <section id="sciaga" className="scroll-mt-24">
      <SubscribeForm
        source="home"
        title="Ściąga raz w tygodniu"
        text="Jedna krótka lekcja mailem: typowy błąd, kilka słówek i jedno zadanie. Po teście poziomu dostajesz ją na swój poziom. Za darmo, bez spamu."
      />
    </section>
  );
}

export function ForParent() {
  return (
    <section className="flex flex-col items-start gap-3 rounded-lg border-[1.5px] border-dashed border-line-strong px-6 py-6">
      <span className="font-display text-h3 font-bold">Dla rodzica</span>
      <p className="max-w-2xl text-ink-2 text-pretty">
        Najwięcej daje 10 minut dziennie, nie 2 godziny przed sprawdzianem. Wyślij dziecku test: wynik pokaże, od czego
        zacząć, a gry na stronie nadają się na codzienną krótką powtórkę.
      </p>
      <ShareButton label="Wyślij dziecku test" path={TEST_HREF} text="Sprawdź swój poziom angielskiego, to zajmuje 3 minuty:" statDetail="parent" />
    </section>
  );
}

export function AboutShort() {
  return (
    <section id="o-mnie" className="grid scroll-mt-24 items-center gap-6 md:grid-cols-[160px_1fr]">
      <Image
        src={portrait}
        alt={site.teacherName}
        sizes="(min-width: 768px) 160px, 40vw"
        placeholder="blur"
        className="w-36 rounded-lg border-[1.5px] border-line-strong md:w-full"
      />
      <div className="flex flex-col gap-2">
        <h2 className="section-title text-h2">Kto to pisze</h2>
        <p className="text-ink-2 text-pretty">
          Jestem {site.teacherName}, uczę angielskiego od {site.teflYear} roku, kiedy zrobiłem kurs TEFL. Zbieram błędy,
          które słyszę na lekcjach, i zamieniam je w krótkie wyjaśnienia. Na co dzień programuję, więc gry i test na tej
          stronie napisałem sam.
        </p>
      </div>
    </section>
  );
}
