import { Check, RotateCcw } from "lucide-react";
import type { SortTile } from "../logic/sort";

export type SortedTile = SortTile & { isCorrect: boolean };

type Props = {
  name: string;
  index: number;
  tiles: SortedTile[];
  lang: string;
  /** A tile is held over the group. */
  isOver: boolean;
  /** The last tile was put here by mistake. */
  isMissed: boolean;
  isDisabled: boolean;
  onChoose: () => void;
};

/** One group: its whole area takes a tile, by click, by drop or by its number. */
export function SortGroup({ name, index, tiles, lang, isOver, isMissed, isDisabled, onChoose }: Props) {
  return (
    <section
      data-group={index}
      className={`relative flex min-h-24 min-w-0 flex-col gap-2 rounded-lg border-2 p-3 transition-colors last:odd:max-lg:col-span-2 lg:min-h-52 ${
        isOver ? "border-accent bg-accent-soft" : isMissed ? "animate-shake border-bad bg-surface" : "border-dashed border-line-strong bg-sunken"
      }`}
    >
      <button
        type="button"
        disabled={isDisabled}
        aria-keyshortcuts={String(index + 1)}
        onClick={onChoose}
        className="flex min-h-8 w-full items-start gap-2 text-left font-display text-[1.0625rem] font-bold leading-tight after:absolute after:inset-0 after:rounded-lg enabled:cursor-pointer"
      >
        <span aria-hidden className="hidden size-6 flex-none place-items-center rounded-[6px] border border-line-strong bg-surface font-mono text-xs font-normal text-ink-2 [@media(pointer:fine)_and_(min-width:64rem)]:grid">
          {index + 1}
        </span>
        <span lang={lang} className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">
          {name}
        </span>
      </button>
      <ul className="flex flex-wrap gap-1.5">
        {tiles.map((tile) => (
          <li
            key={tile.id}
            className={`flex max-w-full animate-land items-center gap-1.5 rounded-[8px] border px-2 py-1 text-[0.9375rem] leading-snug ${tile.isCorrect ? "border-ok bg-ok-soft" : "border-rev bg-rev-soft"}`}
          >
            {tile.isCorrect ? <Check size={15} strokeWidth={2.5} aria-hidden className="flex-none text-ok" /> : <RotateCcw size={14} strokeWidth={2.5} aria-hidden className="flex-none text-rev" />}
            <span lang={lang} className="min-w-0 [overflow-wrap:anywhere]">
              {tile.text}
            </span>
            {tile.isCorrect ? null : <span className="sr-only">(do powtórki)</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
