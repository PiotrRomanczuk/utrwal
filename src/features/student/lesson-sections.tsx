import { SpeakButton } from "@/components/ui/speak-button";

type Phrase = { id: string; en: string; pl: string; example: string | null };
type Verb = { id: string; en: string; pl: string; past: string | null; pastParticiple: string | null };

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="section-title text-h2">
      {title} <span className="font-mono text-sm font-normal text-ink-2">{count}</span>
    </h2>
  );
}

/** Idioms and fixed expressions ("used to", "show up"): stored as kind "idiom", shown as "Wyrażenia". */
export function PhraseList({ phrases }: { phrases: Phrase[] }) {
  return (
    <section>
      <SectionTitle title="Wyrażenia" count={phrases.length} />
      {phrases.map((phrase) => (
        <div key={phrase.id} className="flex flex-col gap-0.5 border-b border-line py-3.5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <mark lang="en" className="px-1 font-display text-lg font-bold">{phrase.en}</mark>
            <SpeakButton text={phrase.en} where="phrase" size={16} className="-my-2 size-8" />
            <span className="text-ink-2">{phrase.pl}</span>
          </div>
          {phrase.example ? (
            <div lang="en" className="text-[0.9375rem] italic text-ink-2">
              {phrase.example}
              <SpeakButton text={phrase.example} where="example" size={15} className="-my-2 ml-1 size-7 align-middle" />
            </div>
          ) : null}
        </div>
      ))}
    </section>
  );
}

export function VerbTable({ verbs }: { verbs: Verb[] }) {
  return (
    <section>
      <SectionTitle title="Czasowniki nieregularne" count={verbs.length} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] border-collapse">
          <thead>
            <tr>
              {["I", "II", "III", "PL"].map((label) => (
                <th key={label} className="label-mono border-b border-line py-2.5 pr-3 text-left font-medium">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {verbs.map((verb) => (
              <tr key={verb.id}>
                <td lang="en" className="border-b border-line py-2.5 pr-3 font-semibold">
                  {verb.en}
                  <SpeakButton text={[verb.en, verb.past, verb.pastParticiple].filter(Boolean).join(", ")} where="verb" size={16} className="-my-2 ml-1 size-8 align-middle" />
                </td>
                <td lang="en" className="border-b border-line py-2.5 pr-3">{verb.past}</td>
                <td lang="en" className="border-b border-line py-2.5 pr-3">{verb.pastParticiple}</td>
                <td className="border-b border-line py-2.5 text-ink-2">{verb.pl}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
