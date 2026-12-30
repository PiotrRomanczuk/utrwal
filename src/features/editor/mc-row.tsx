"use client";

import { inputClass, labelClass } from "@/components/ui/field";
import { MC_LETTERS } from "@/features/lessons/lesson-schema";
import type { ExerciseRow } from "./draft";
import { RemoveButton } from "./sections";

type Props = { row: ExerciseRow; index: number; onChange: (row: ExerciseRow) => void; onRemove: () => void };

/** One A–D question about the group's text: the question, four options in paper order, the correct letter. */
export function McRow({ row, index, onChange, onRemove }: Props) {
  const field = `${inputClass} bg-bg font-normal`;
  const setOption = (at: number, value: string) => onChange({ ...row, options: MC_LETTERS.map((_, i) => (i === at ? value : (row.options[i] ?? ""))) });
  return (
    <li className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-2 gap-y-2 border-t border-line py-3">
      <span className="pt-2 font-mono text-[0.8125rem] text-ink-2">{index + 1}</span>
      <div className="flex flex-col gap-2">
        <span className="self-start rounded-sm bg-accent-soft px-2 py-0.5 font-mono text-xs uppercase tracking-[0.06em]">Pytanie A–D</span>
        <label className={labelClass}>
          Pytanie
          <input value={row.prompt} placeholder="6.1. In the first paragraph, we learn that the narrator" onChange={(event) => onChange({ ...row, prompt: event.target.value })} className={field} />
        </label>
        {MC_LETTERS.map((letter, at) => (
          <label key={letter} className={`${labelClass} grid grid-cols-[24px_minmax(0,1fr)] items-center gap-2`}>
            <span className="font-mono">{letter}.</span>
            <input value={row.options[at] ?? ""} aria-label={`Odpowiedź ${letter}`} onChange={(event) => setOption(at, event.target.value)} className={field} />
          </label>
        ))}
        <div className="grid gap-2 sm:grid-cols-[140px_minmax(0,1fr)_44px] sm:items-end">
          <label className={labelClass}>
            Poprawna
            <select value={row.answers[0] ?? "A"} onChange={(event) => onChange({ ...row, answers: [event.target.value] })} className={field}>
              {MC_LETTERS.map((letter) => (
                <option key={letter} value={letter}>
                  {letter}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Wyjaśnienie
            <input value={row.explanation} placeholder="W tekście: …" onChange={(event) => onChange({ ...row, explanation: event.target.value })} className={field} />
          </label>
          <RemoveButton label={`Usuń pytanie ${index + 1}`} onClick={onRemove} />
        </div>
      </div>
    </li>
  );
}
