import Link from "next/link";
import { Check, RotateCcw } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import type { MaturaItemView } from "@/db/queries/matura";
import { isPassing, type CheckResult } from "../check";
import { MASTERY, pct } from "../status";

export type Outcome = { item: MaturaItemView; answer: string; result: CheckResult };

type Props = { outcomes: Outcome[]; unit: { id: string; passed: number; attempts: number }; exitHref: string; onRestart: () => void };

/** Calm end of a session: score, unit progress against the 80% mastery line, what to look at again. */
export function SessionSummary({ outcomes, unit, exitHref, onRestart }: Props) {
  const passed = outcomes.filter((outcome) => isPassing(outcome.result.verdict)).length;
  const before = unit.attempts ? pct(unit.passed / unit.attempts) : 0;
  const after = pct((unit.passed + passed) / Math.max(1, unit.attempts + outcomes.length));
  const toReview = outcomes.filter((outcome) => outcome.result.verdict !== "ok");
  const threshold = pct(MASTERY.passRate);

  return (
    <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col gap-7 px-5 pb-12 pt-9">
      <div>
        <div className="label-mono">Ćwicz · {unit.id} · koniec sesji</div>
        <div className="mt-2 flex animate-celebrate items-center gap-4">
          <span className="font-display text-[4.5rem] font-extrabold leading-none tracking-[-0.04em]">
            {passed}/{outcomes.length}
          </span>
          {passed === outcomes.length ? <Check size={40} className="animate-pop text-ok [animation-delay:var(--motion-reward)]" aria-label="Wszystko dobrze" /> : null}
        </div>
      </div>
      <section aria-label="Postęp działu">
        <div className="flex items-baseline justify-between gap-3">
          <strong className="font-display text-xl">
            {unit.id}: {unit.attempts ? `${before}% → ` : ""}
            {after}%
          </strong>
          <span className="text-[0.875rem] text-ink-2">próg opanowania {threshold}%</span>
        </div>
        <div className="relative mt-2 h-2.5 rounded-full bg-line">
          <span className="absolute inset-y-0 left-0 origin-left animate-grow rounded-full bg-accent [animation-delay:var(--motion-slow)]" style={{ width: `${after}%` }} />
          <span className="absolute -inset-y-1 w-0.5 bg-ok" style={{ left: `${threshold}%` }} aria-hidden />
        </div>
        <p className="mt-2 text-[0.9375rem] text-ink-2">
          {after >= threshold ? "Powyżej progu. Opanowanie liczy się po drugiej sesji, co najmniej tydzień później." : "Ćwicz dalej: opanowanie to 80% w dwóch sesjach w odstępie tygodnia."}
        </p>
      </section>
      {toReview.length ? (
        <section className="stagger-enter">
          <h2 className="section-title text-xl">Do powtórki</h2>
          {toReview.map(({ item, answer, result }) => (
            <div key={item.id} className="grid grid-cols-[48px_minmax(0,1fr)] gap-3 border-b border-line py-3">
              <span className="font-mono text-[0.8125rem] text-ink-2">{result.verdict === "spelling" ? "✓ ort." : item.number}</span>
              <div className="flex flex-col gap-1">
                <span className="font-reading text-[1.0625rem]">{item.stem.replace("___", result.expected)}</span>
                <span className="text-[0.875rem] text-ink-2">
                  Twoja odpowiedź: <span className={result.verdict === "spelling" ? "" : "text-bad"}>{answer}</span> · {result.reason}
                </span>
              </div>
            </div>
          ))}
        </section>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onRestart} className={buttonClass("primary", "student", "flex-1")}>
          <RotateCcw size={18} aria-hidden />
          Jeszcze jedna sesja
        </button>
        <Link href={exitHref} className={buttonClass("secondary", "student", "flex-1")}>
          Wróć do działu
        </Link>
      </div>
    </main>
  );
}
