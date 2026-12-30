"use client";

import type { SortTile } from "../logic/sort";
import { settle, usePointerDrag, type DragPoint } from "./use-pointer-drag";

type Props = {
  tiles: SortTile[];
  /** The tile a number key or a click on a group puts away. */
  currentId: string | undefined;
  lang: string;
  onPick: (id: string) => void;
  onHover: (group: number | null) => void;
  onDrop: (id: string, group: number) => void;
};

/** Group under the pointer; the dragged tile lets the pointer through, so it never hides the group. */
function groupAt({ x, y }: DragPoint): number | null {
  const group = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-group]")?.dataset.group;
  return group === undefined ? null : Number(group);
}

/** Tiles still to be sorted. Each can be dragged, or picked and then sent to a group. */
export function SortTray({ tiles, currentId, lang, onPick, onHover, onDrop }: Props) {
  const drag = usePointerDrag({
    onStart: (element) => {
      element.classList.add("pointer-events-none", "relative", "z-20", "shadow-lg");
      onPick(element.dataset.tile ?? "");
    },
    onMove: (element, point, start) => {
      element.style.transform = `translate(${point.x - start.x}px, ${point.y - start.y}px) rotate(-2deg)`;
      onHover(groupAt(point));
    },
    onEnd: (element, point) => {
      const group = point ? groupAt(point) : null;
      element.classList.remove("pointer-events-none", "relative", "z-20", "shadow-lg");
      onHover(null);
      if (group === null) settle(element);
      else onDrop(element.dataset.tile ?? "", group);
    },
  });
  return (
    <div role="group" aria-label="Kafelki do posortowania" data-testid="sort-tray" className="flex min-h-12 flex-wrap gap-2 lg:min-h-14 lg:gap-2.5 stagger-enter">
      {tiles.map((tile) => (
        <button
          key={tile.id}
          type="button"
          lang={lang}
          data-tile={tile.id}
          aria-pressed={tile.id === currentId}
          onClick={() => onPick(tile.id)}
          {...drag}
          className={`min-h-11 max-w-full cursor-grab touch-none select-none rounded-[10px] border-2 px-3 py-1.5 text-left text-base font-medium leading-snug lg:min-h-12 lg:px-3.5 lg:py-2 lg:text-[1.0625rem] [overflow-wrap:anywhere] active:cursor-grabbing ${
            tile.id === currentId ? "border-accent bg-accent-soft" : "border-line-strong bg-surface"
          }`}
        >
          {tile.text}
        </button>
      ))}
    </div>
  );
}
