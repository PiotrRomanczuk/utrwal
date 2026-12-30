"use client";

import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { inputClass } from "@/components/ui/field";
import { Note } from "@/components/ui/markdown";
import { SectionHeader } from "./sections";

type Props = {
  planMd: string;
  rationaleMd: string;
  onChange: (change: { planMd?: string; rationaleMd?: string }) => void;
  /** Read-only checks A–D, rendered on the server. */
  prepPanel: ReactNode;
};

/** Teacher-only: the 60-minute plan, why the lesson looks like this, and the nightly checks. */
export function PlanSection({ planMd, rationaleMd, onChange, prepPanel }: Props) {
  return (
    <section className="flex flex-col gap-3">
      <SectionHeader title="Plan lekcji">
        <span className="flex items-center gap-1.5 font-mono text-xs font-normal text-ink-2">
          <Lock size={12} aria-hidden />
          tylko dla nauczyciela · Markdown
        </span>
      </SectionHeader>
      {prepPanel}
      <div className="flex flex-wrap gap-3">
        <textarea
          id="plan-md"
          aria-label="Plan lekcji (Markdown)"
          value={planMd}
          onChange={(event) => onChange({ planMd: event.target.value })}
          rows={10}
          placeholder={"1. Rozgrzewka (5 min): …\n2. …"}
          className="min-w-0 flex-[1_1_380px] resize-y rounded-[10px] border-[1.5px] border-line-strong bg-surface p-3.5 font-mono text-[0.84rem] leading-[1.6]"
        />
        <div className="min-w-0 flex-[1_1_380px] rounded-[10px] border border-line bg-surface px-4 py-3.5">
          {planMd.trim() ? <Note markdown={planMd} /> : <span className="text-ink-2">Podgląd planu pojawi się tutaj.</span>}
        </div>
      </div>
      <label htmlFor="rationale-md" className="flex flex-col gap-1 text-[0.8125rem] font-semibold">
        Uzasadnienie (krok programu, wykorzystane błędy ucznia)
        <textarea
          id="rationale-md"
          value={rationaleMd}
          onChange={(event) => onChange({ rationaleMd: event.target.value })}
          rows={4}
          className={`${inputClass} resize-y py-2.5 font-normal`}
        />
      </label>
    </section>
  );
}
