import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import type { MaturaItemView } from "@/db/queries/matura";
import { isPassing, type CheckResult } from "../check";
import { clock } from "../labels";
import { VerdictPanel } from "./verdict-panel";

type Props = {
  items: MaturaItemView[];
  answers: string[];
  results: CheckResult[];
  seconds: number;
  goalSeconds: number;
  exitHref: string;
};

function averageNational(items: MaturaItemView[]): number | null {
  const known = items.filter((item) => item.nationalPct !== null);
  return known.length ? Math.round(known.reduce((sum, item) => sum + (item.nationalPct ?? 0), 0) / known.length) : null;
}

export function SheetResult({ items, answers, results, seconds, goalSeconds, exitHref }: Props) {
  const passed = results.filter((result) => isPassing(result.verdict)).length;
  const national = averageNational(items);
  return (
    <main className="stagger-enter mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-7 px-5 pb-12 pt-8">
      <div className="flex flex-wrap items-end gap-5">
        <span className="animate-celebrate font-display text-[4.5rem] font-extrabold leading-none tracking-[-0.04em]">
          {passed}/{items.length}
        </span>
        <div className="pb-2 font-mono text-[0.875rem]">
          <div>czas {clock(seconds)}</div>
          <div className="text-ink-2">cel {clock(goalSeconds)}</div>
        </div>
      </div>
      {national !== null ? (
        <p className="text-[1.0625rem]">
          Średnia krajowa za te zadania: {national}%. Ty: {Math.round((passed / items.length) * 100)}%.
        </p>
      ) : null}
      {items.map((item, index) => (
        <section key={item.id} className="flex flex-col gap-2">
          <span className="font-mono text-[0.875rem] font-semibold">
            {item.number}
            {item.keyword ? ` · ${item.keyword}` : ""}
          </span>
          <VerdictPanel result={results[index]} given={answers[index]} nationalPct={item.nationalPct} sheet={item.sheet} />
        </section>
      ))}
      <Link href={exitHref} className={buttonClass("primary", "student")}>
        Wróć do książki
      </Link>
    </main>
  );
}
