"use client";

import { useState } from "react";
import { Check, ChevronUp, Pencil } from "lucide-react";
import { inputClass, labelClass } from "@/components/ui/field";
import type { ExerciseRow } from "./draft";
import { RemoveButton } from "./sections";

const TYPE_LABEL: Record<Exclude<ExerciseRow["type"], "tfni" | "mc" | "sort">, string> = { gap: "Luka", fix: "Popraw błąd", order: "Kolejność" };
const PLACEHOLDER = { gap: "If it ___ (rain), I will stay home.", fix: "She don't like cats.", order: "At the airport" };

/** A gap, fix or order exercise: one line "prompt → answers" until opened for editing. */
export function ExerciseCard({ row, onChange, onRemove }: { row: ExerciseRow; onChange: (row: ExerciseRow) => void; onRemove: () => void }) {
  // New, empty exercises open for editing; saved ones start as one line so a long lesson stays scannable.
  const [isOpen, setOpen] = useState(!row.prompt);
  // Reading questions are edited in their TfniGroup block, tiles in their SortCard.
  if (row.type === "tfni" || row.type === "mc" || row.type === "sort") return null;
  const isOrder = row.type === "order";
  const setAnswer = (index: number, value: string) => onChange({ ...row, answers: row.answers.map((answer, position) => (position === index ? value : answer)) });
  const field = `${inputClass} bg-bg font-normal`;
  const badge = <span className="flex-none rounded-sm bg-accent-soft px-2 py-0.5 font-mono text-xs uppercase tracking-[0.06em]">{TYPE_LABEL[row.type]}</span>;
  if (!isOpen) {
    return (
      <div className="flex min-h-12 items-center gap-3 rounded-[10px] border border-line bg-surface pl-3">
        {badge}
        <button type="button" onClick={() => setOpen(true)} className="flex min-w-0 flex-1 cursor-pointer items-baseline gap-2 py-2 text-left">
          <span className="truncate font-reading">{row.prompt || "(puste polecenie)"}</span>
          <span className="flex-none text-ink-2">→</span>
          <span className="max-w-[40%] flex-none truncate font-mono text-[0.8125rem] text-ok">{row.answers.filter(Boolean).join(isOrder ? " → " : " / ") || "brak odpowiedzi"}</span>
        </button>
        <button type="button" onClick={() => setOpen(true)} aria-label="Edytuj ćwiczenie" className="grid size-11 flex-none cursor-pointer place-items-center text-ink-2">
          <Pencil size={16} aria-hidden />
        </button>
        <RemoveButton label="Usuń ćwiczenie" onClick={onRemove} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-line-strong bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        {badge}
        <div className="flex items-center">
          <button type="button" onClick={() => setOpen(false)} className="flex min-h-11 cursor-pointer items-center gap-1 px-2 text-[0.875rem] font-semibold text-accent">
            <ChevronUp size={16} aria-hidden />
            Zwiń
          </button>
          <RemoveButton label="Usuń ćwiczenie" onClick={onRemove} />
        </div>
      </div>
      <label className={labelClass}>
        Polecenie
        <input value={row.prompt} placeholder={PLACEHOLDER[row.type]} onChange={(event) => onChange({ ...row, prompt: event.target.value })} className={field} />
      </label>
      <div className={labelClass}>
        {isOrder ? "Kroki od pierwszego do ostatniego (3–9)" : "Poprawne odpowiedzi"}
        <div className="flex flex-col gap-1.5">
          {row.answers.map((answer, index) => (
            <div key={index} className="flex items-center gap-1.5 rounded-[6px] bg-ok-soft pl-2.5 text-ok">
              {isOrder ? <span className="font-mono text-xs">{index + 1}</span> : <Check size={14} strokeWidth={3} aria-hidden />}
              <input aria-label={`${isOrder ? "Krok" : "Poprawna odpowiedź"} ${index + 1}`} value={answer} onChange={(event) => setAnswer(index, event.target.value)} className="min-h-9 min-w-0 flex-1 bg-transparent px-1 text-sm font-normal text-ink" />
            </div>
          ))}
          <button type="button" onClick={() => onChange({ ...row, answers: [...row.answers, ""] })} className="min-h-8 cursor-pointer self-start rounded-[6px] border-[1.5px] border-dashed border-line-strong px-2.5 text-[0.8125rem] font-normal text-ink-2">
            {isOrder ? "+ krok" : "+ wariant"}
          </button>
        </div>
      </div>
      <label className={labelClass}>
        Wyjaśnienie
        <input value={row.explanation} onChange={(event) => onChange({ ...row, explanation: event.target.value })} className={field} />
      </label>
    </div>
  );
}
