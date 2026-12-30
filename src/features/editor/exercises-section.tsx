"use client";

import { buttonClass } from "@/components/ui/button";
import { isReadingType } from "@/features/games/logic/reading";
import { emptyExercise, type ExerciseRow } from "./draft";
import { ExerciseCard } from "./exercise-card";
import { SectionHeader } from "./sections";
import { SortCard } from "./sort-card";
import { TfniGroup } from "./tfni-card";

/** Same text or question, and for tiles the same groups. */
const belongTogether = (a: ExerciseRow, b: ExerciseRow) => a.context === b.context && (a.type !== "sort" || a.options.join("\n") === b.options.join("\n"));

type Block = { kind: "single"; row: ExerciseRow } | { kind: "tfni" | "sort"; rows: ExerciseRow[] };

/** Consecutive reading questions (tfni / mc) with the same text, or tiles of one sorting board, form one block; everything else stays one card per exercise. */
export function toBlocks(rows: readonly ExerciseRow[]): Block[] {
  const blocks: Block[] = [];
  for (const row of rows) {
    const last = blocks.at(-1);
    const isReading = isReadingType(row.type);
    const kind = isReading ? "tfni" : row.type === "sort" ? "sort" : "single";
    if (kind === "single") blocks.push({ kind, row });
    else if (last?.kind === kind && belongTogether(last.rows[0], row)) last.rows.push(row);
    else blocks.push({ kind, rows: [row] });
  }
  return blocks;
}

export function ExercisesSection({ rows, onChange }: { rows: ExerciseRow[]; onChange: (rows: ExerciseRow[]) => void }) {
  // A new statement starts with the text of the previous one: several statements share one text.
  const lastText = rows.findLast((row) => isReadingType(row.type))?.context ?? "";
  const insertAfter = (block: ExerciseRow[], row: ExerciseRow) => {
    const at = rows.findIndex((entry) => entry.key === block.at(-1)?.key) + 1;
    onChange([...rows.slice(0, at), row, ...rows.slice(at)]);
  };
  return (
    <section className="flex flex-col gap-3">
      <SectionHeader title="Ćwiczenia" />
      <div className="flex flex-col gap-2">
        {toBlocks(rows).map((block) =>
          block.kind === "single" ? (
            <ExerciseCard
              key={block.row.key}
              row={block.row}
              onChange={(next) => onChange(rows.map((entry) => (entry.key === block.row.key ? next : entry)))}
              onRemove={() => onChange(rows.filter((entry) => entry.key !== block.row.key))}
            />
          ) : block.kind === "sort" ? (
            <SortCard
              key={block.rows[0].key}
              rows={block.rows}
              onChange={(next) => {
                // The whole board is replaced where it stood, tiles added or removed included.
                const keys = new Set(block.rows.map((row) => row.key));
                const at = rows.findIndex((row) => keys.has(row.key));
                onChange([...rows.slice(0, at), ...next, ...rows.slice(at).filter((row) => !keys.has(row.key))]);
              }}
            />
          ) : (
            <TfniGroup
              key={block.rows[0].key}
              rows={block.rows}
              onChange={(next) => onChange(rows.map((entry) => (entry.key === next.key ? next : entry)))}
              onTextChange={(context) => {
                const keys = new Set(block.rows.map((row) => row.key));
                onChange(rows.map((entry) => (keys.has(entry.key) ? { ...entry, context } : entry)));
              }}
              onRemove={(key) => onChange(rows.filter((entry) => entry.key !== key))}
              onAdd={() => insertAfter(block.rows, emptyExercise("tfni", block.rows[0].context))}
              onAddChoice={() => insertAfter(block.rows, emptyExercise("mc", block.rows[0].context))}
            />
          ),
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onChange([...rows, emptyExercise("gap")])} className={buttonClass("secondary", "panel")}>
          + Luka
        </button>
        <button type="button" onClick={() => onChange([...rows, emptyExercise("fix")])} className={buttonClass("secondary", "panel")}>
          + Popraw błąd
        </button>
        <button type="button" onClick={() => onChange([...rows, emptyExercise("tfni", lastText)])} className={buttonClass("secondary", "panel")}>
          + Prawda / fałsz / BI
        </button>
        <button type="button" onClick={() => onChange([...rows, emptyExercise("mc", lastText)])} className={buttonClass("secondary", "panel")}>
          + Pytanie A–D do tekstu
        </button>
        <button type="button" onClick={() => onChange([...rows, emptyExercise("sort")])} className={buttonClass("secondary", "panel")}>
          + Sortowanie
        </button>
        <button type="button" onClick={() => onChange([...rows, emptyExercise("order")])} className={buttonClass("secondary", "panel")}>
          + Kolejność
        </button>
      </div>
    </section>
  );
}
