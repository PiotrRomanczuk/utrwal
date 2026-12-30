"use client";

import { GAMES, isGameSlug } from "@/features/games/catalog";
import { emptyTask, type TaskRow } from "./draft";
import { AddButton, RemoveButton, SectionHeader } from "./sections";

type Props = { rows: TaskRow[]; onChange: (rows: TaskRow[]) => void };

/** Homework list; a task tied to a game links to it and ticks itself after a finished round. */
export function TasksSection({ rows, onChange }: Props) {
  const update = (key: string, change: Partial<TaskRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  return (
    <section className="min-w-0 flex-[1_1_380px]">
      <SectionHeader title="Zadanie domowe" />
      {rows.map((row, index) => (
        <div key={row.key} className="flex flex-wrap items-center gap-x-2 border-b border-line">
          <span className="w-5 font-mono text-[0.8125rem] text-ink-2">{index + 1}</span>
          <input
            aria-label={`Zadanie domowe ${index + 1}`}
            value={row.text}
            placeholder="Co uczeń ma zrobić przed następną lekcją"
            onChange={(event) => update(row.key, { text: event.target.value })}
            className="min-h-12 min-w-0 flex-[1_1_200px] bg-transparent px-1"
          />
          <select
            aria-label={`Gra do zadania ${index + 1}`}
            value={row.game ?? ""}
            onChange={(event) => update(row.key, { game: isGameSlug(event.target.value) ? event.target.value : null })}
            className="min-h-9 rounded-md border border-line bg-surface px-2 text-small"
          >
            <option value="">bez gry</option>
            {GAMES.map((game) => (
              <option key={game.slug} value={game.slug}>
                {game.name}
              </option>
            ))}
          </select>
          <RemoveButton label={`Usuń: Zadanie domowe ${index + 1}`} onClick={() => onChange(rows.filter((entry) => entry.key !== row.key))} />
        </div>
      ))}
      <AddButton label="Dodaj zadanie" onClick={() => onChange([...rows, emptyTask()])} />
    </section>
  );
}
