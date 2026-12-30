import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { getSharedVerbs } from "@/db/queries/student";
import { JsonLd } from "@/components/ui/json-ld";
import { SiteFooter } from "@/features/landing/footer";
import { breadcrumbSchema } from "@/features/landing/schema";
import { PUBLIC_PAGES, publicMetadata } from "@/features/landing/seo";
import { SiteHeader } from "@/features/landing/header";
import { LESSONS_HREF, site } from "@/features/landing/site";

export const metadata: Metadata = publicMetadata(PUBLIC_PAGES.verbs);

/** Full header from tablet width; phones get the short one so the four columns fit. */
const COLUMNS = [
  ["Bezokolicznik", "I"],
  ["II forma", "II"],
  ["III forma", "III"],
  ["Po polsku", "PL"],
] as const;

const TIPS = [
  "Ucz się grupami, które brzmią podobnie: sing – sang – sung, drink – drank – drunk, swim – swam – swum.",
  "Osobna grupa: wszystkie trzy formy takie same, np. cut – cut – cut, put – put – put, let – let – let.",
  "II forma (past simple) służy do opowiadania o przeszłości: I went to school.",
  "III forma (past participle) pojawia się w present perfect i stronie biernej: I have gone, it was written.",
  "Codziennie 5 minut działa lepiej niż godzina raz w tygodniu.",
];

export default async function IrregularVerbsPage() {
  const verbs = await getSharedVerbs();
  return (
    <>
      <JsonLd data={breadcrumbSchema(PUBLIC_PAGES.verbs)} />
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-5 py-12">
        <section className="flex flex-col gap-4">
          <span className="label-mono">Darmowe ćwiczenie · bez logowania</span>
          <h1 className="font-display text-display font-extrabold tracking-tight text-balance">Czasowniki nieregularne</h1>
          <p className="max-w-2xl text-ink-2 text-pretty">
            {verbs.length} najczęstszych czasowników nieregularnych w trzech formach, z tłumaczeniem. Najpierw przejrzyj
            tabelę, potem sprawdź się w krótkiej rundzie: widzisz bezokolicznik, wpisujesz II formę (past simple) i III
            formę (past participle).
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/czasowniki-nieregularne/graj" className={buttonClass("primary", "student")}>
              Sprawdź się: 10 czasowników
            </Link>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="section-title text-h2">Tabela: trzy formy</h2>
          <div className="overflow-x-auto rounded-lg border-[1.5px] border-line bg-surface">
            <table className="w-full min-w-[340px] border-collapse text-left text-small sm:text-base">
              <thead>
                <tr className="bg-sunken">
                  {COLUMNS.map(([full, short]) => (
                    <th key={full} scope="col" className="label-mono border-b border-line-strong px-3 py-2.5 font-medium sm:px-4">
                      <span aria-hidden className="sm:hidden">
                        {short}
                      </span>
                      <span className="sr-only sm:not-sr-only">{full}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {verbs.map((verb) => (
                  <tr key={verb.id} className="border-b border-line last:border-b-0">
                    <th scope="row" lang="en" className="px-3 py-2.5 sm:px-4 font-semibold">
                      {verb.en}
                    </th>
                    <td lang="en" className="px-3 py-2.5 sm:px-4">{verb.past}</td>
                    <td lang="en" className="px-3 py-2.5 sm:px-4">{verb.pastParticiple}</td>
                    <td className="px-3 py-2.5 sm:px-4 text-ink-2">{verb.pl}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="section-title text-h2">Jak się ich nauczyć</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5 text-ink-2">
            {TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col items-start gap-3 rounded-lg border-[1.5px] border-ink bg-hl px-6 py-7 text-hl-ink">
          <h2 className="font-display text-h2 font-bold">Chcesz ćwiczyć słówka z własnych lekcji?</h2>
          <p className="max-w-2xl text-pretty">
            Na korepetycjach z angielskiego online ({site.price} zł / {site.lessonMinutes} min, {site.grades}) po każdej
            lekcji uczeń dostaje notatkę, a słówka i czasowniki z zajęć trafiają do takich gier jak ta.
          </p>
          <Link href={LESSONS_HREF} className={buttonClass("primary", "student")}>
            Zobacz, jak wyglądają lekcje
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
