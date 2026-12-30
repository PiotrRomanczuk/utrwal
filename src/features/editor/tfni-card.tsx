"use client";

import { inputClass, labelClass } from "@/components/ui/field";
import { TFNI_ANSWERS } from "@/features/lessons/lesson-schema";
import type { ExerciseRow } from "./draft";
import { McRow } from "./mc-row";
import { AddButton, RemoveButton } from "./sections";

const ANSWER_LABEL: Record<(typeof TFNI_ANSWERS)[number], string> = { T: "Prawda (T)", F: "Fałsz (F)", NI: "Brak informacji (NI)" };

type Props = {
  rows: ExerciseRow[];
  onChange: (row: ExerciseRow) => void;
  onTextChange: (context: string) => void;
  onRemove: (key: string) => void;
  onAdd: () => void;
  onAddChoice: () => void;
};

/**
 * Consecutive reading questions about one text (true / false / not-in-the-text statements and A–D questions), text shown once.
 * Each question still stores its own copy of the text; editing it here updates the whole group.
 */
export function TfniGroup({ rows, onChange, onTextChange, onRemove, onAdd, onAddChoice }: Props) {
  const field = `${inputClass} bg-bg font-normal`;
  return (
    <div className="col-span-full flex flex-col gap-3 rounded-[10px] border border-line-strong bg-surface p-4">
      <span className="self-start rounded-sm bg-accent-soft px-2 py-0.5 font-mono text-xs uppercase tracking-[0.06em]">Czytanie · {rows.length}</span>
      <label className={labelClass}>
        Tekst (wspólny dla zdań poniżej)
        <textarea
          value={rows[0]?.context ?? ""}
          rows={5}
          placeholder="Krótki tekst, którego dotyczą zdania."
          onChange={(event) => onTextChange(event.target.value)}
          className={`${field} resize-y py-2`}
        />
      </label>
      <ol className="flex flex-col">
        {rows.map((row, index) =>
          row.type === "mc" ? (
            <McRow key={row.key} row={row} index={index} onChange={onChange} onRemove={() => onRemove(row.key)} />
          ) : (
            <li key={row.key} className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-2 gap-y-2 border-t border-line py-3 sm:grid-cols-[24px_minmax(0,1.4fr)_170px_minmax(0,1fr)_44px] sm:items-end">
              <span className="pt-2 font-mono text-[0.8125rem] text-ink-2 sm:pb-3">{index + 1}</span>
              <label className={labelClass}>
                Zdanie
                <input value={row.prompt} placeholder="Tom has never been to London." onChange={(event) => onChange({ ...row, prompt: event.target.value })} className={field} />
              </label>
              <label className={`${labelClass} col-start-2 sm:col-start-auto`}>
                Odpowiedź
                <select value={row.answers[0] ?? "T"} onChange={(event) => onChange({ ...row, answers: [event.target.value] })} className={field}>
                  {TFNI_ANSWERS.map((answer) => (
                    <option key={answer} value={answer}>
                      {ANSWER_LABEL[answer]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={`${labelClass} col-start-2 sm:col-start-auto`}>
                Wyjaśnienie
                <input value={row.explanation} placeholder="W tekście: …" onChange={(event) => onChange({ ...row, explanation: event.target.value })} className={field} />
              </label>
              <div className="col-start-2 sm:col-start-auto">
                <RemoveButton label={`Usuń zdanie ${index + 1}`} onClick={() => onRemove(row.key)} />
              </div>
            </li>
          ),
        )}
      </ol>
      <div className="flex flex-wrap gap-2">
        <AddButton label="Dodaj zdanie P/F/BI do tego tekstu" onClick={onAdd} />
        <AddButton label="Dodaj pytanie A–D do tego tekstu" onClick={onAddChoice} />
      </div>
    </div>
  );
}
