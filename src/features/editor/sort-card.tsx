"use client";

import { inputClass, labelClass } from "@/components/ui/field";
import { SORT_GROUPS } from "@/features/games/logic/sort";
import { emptyExercise, type ExerciseRow } from "./draft";
import { AddButton, RemoveButton } from "./sections";

type Props = { rows: ExerciseRow[]; onChange: (rows: ExerciseRow[]) => void };

const freeName = (options: string[]) => [1, 2, 3, 4, 5, 6].map((number) => `Grupa ${number}`).find((name) => !options.includes(name)) ?? "Grupa";

/** One sorting board: its question and groups once, then a line per tile. Every tile stores its own copy of both. */
export function SortCard({ rows, onChange }: Props) {
  const field = `${inputClass} bg-bg font-normal`;
  const { context, options } = rows[0];
  const setRow = (key: string, change: Partial<ExerciseRow>) => onChange(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  /** Tiles follow their group when it is renamed; two groups of one name could not be told apart, so that is refused. */
  function renameGroup(at: number, input: HTMLInputElement) {
    const name = input.value.trim();
    if (!name || options.includes(name)) {
      input.value = options[at];
      return;
    }
    onChange(rows.map((row) => ({ ...row, options: options.map((option, index) => (index === at ? name : option)), answers: row.answers[0] === options[at] ? [name] : row.answers })));
  }
  const setGroups = (next: string[]) => onChange(rows.map((row) => ({ ...row, options: next, answers: [next.includes(row.answers[0]) ? row.answers[0] : next[0]] })));
  const addTile = () => onChange([...rows, { ...emptyExercise("sort", context), options, answers: [options[0]] }]);
  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-line-strong bg-surface p-4">
      <span className="self-start rounded-sm bg-accent-soft px-2 py-0.5 font-mono text-xs uppercase tracking-[0.06em]">Sortowanie · {rows.length}</span>
      <label className={labelClass}>
        Pytanie nad grupami
        <input value={context} placeholder="Countable or uncountable?" onChange={(event) => onChange(rows.map((row) => ({ ...row, context: event.target.value })))} className={field} />
      </label>
      <div className={labelClass}>
        Grupy ({SORT_GROUPS.min}–{SORT_GROUPS.max})
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map((name, at) => (
            <div key={name} className="flex items-center gap-1">
              <input aria-label={`Grupa ${at + 1}`} defaultValue={name} onBlur={(event) => renameGroup(at, event.target)} className={field} />
              {options.length > SORT_GROUPS.min ? <RemoveButton label={`Usuń grupę ${at + 1}`} onClick={() => setGroups(options.filter((_, index) => index !== at))} /> : null}
            </div>
          ))}
        </div>
        {options.length < SORT_GROUPS.max ? <AddButton label="grupa" onClick={() => setGroups([...options, freeName(options)])} /> : null}
      </div>
      <ol className="flex flex-col">
        {rows.map((row, index) => (
          <li key={row.key} className="grid gap-2 border-t border-line py-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_44px] sm:items-end">
            <label className={labelClass}>
              Kafelek {index + 1}
              <input value={row.prompt} onChange={(event) => setRow(row.key, { prompt: event.target.value })} className={field} />
            </label>
            <label className={labelClass}>
              Grupa
              <select value={options.indexOf(row.answers[0])} onChange={(event) => setRow(row.key, { answers: [options[Number(event.target.value)]] })} className={field}>
                {options.map((name, at) => (
                  <option key={name} value={at}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Wyjaśnienie
              <input value={row.explanation} onChange={(event) => setRow(row.key, { explanation: event.target.value })} className={field} />
            </label>
            <RemoveButton label={`Usuń kafelek ${index + 1}`} onClick={() => onChange(rows.filter((entry) => entry.key !== row.key))} />
          </li>
        ))}
      </ol>
      <AddButton label="kafelek" onClick={addTile} />
    </div>
  );
}
