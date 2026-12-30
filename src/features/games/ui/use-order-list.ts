import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { moveTo } from "../logic/order";
import { settle, usePointerDrag } from "./use-pointer-drag";

const isMotionReduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const rowsOf = (list: HTMLElement | null) => [...(list?.querySelectorAll<HTMLElement>("[data-step]") ?? [])];

/** Rows that changed place glide there; the dragged one follows the pointer instead. Offsets ignore running animations. */
function useGlide(list: RefObject<HTMLElement | null>, order: readonly number[], held: RefObject<HTMLElement | null>) {
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const rows = rowsOf(list.current);
    for (const row of rows) {
      const before = tops.current.get(row.dataset.step ?? "");
      if (before === undefined || before === row.offsetTop || row === held.current || isMotionReduced()) continue;
      row.animate?.([{ transform: `translateY(${before - row.offsetTop}px)` }, { transform: "none" }], { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
    tops.current = new Map(rows.map((row) => [row.dataset.step ?? "", row.offsetTop]));
  }, [list, order, held]);
}

/** Where a row held at `top` belongs: it passes a neighbour once its edge crosses the neighbour's middle. */
function targetIndex(rows: HTMLElement[], held: HTMLElement, top: number): number {
  const from = rows.indexOf(held);
  const middle = (row: HTMLElement) => row.offsetTop + row.offsetHeight / 2;
  const below = rows.filter((row, index) => index > from && top + held.offsetHeight > middle(row)).length;
  const above = rows.filter((row, index) => index < from && top < middle(row)).length;
  return from + below - above;
}

/** The student's order of steps, changed by dragging or by `move`; `start` is where a question begins. */
export function useOrderList(start: readonly number[]) {
  const [order, setOrder] = useState<number[]>([...start]);
  const list = useRef<HTMLOListElement>(null);
  const held = useRef<HTMLElement | null>(null);
  /** Wanted top of the held row inside the list, and where on the row the pointer took it. */
  const grip = useRef({ top: 0, inRow: 0 });
  useGlide(list, order, held);

  /** Keeps the held row under the pointer, also right after the rows around it changed places. */
  function follow() {
    const row = held.current;
    if (row) row.style.transform = `translateY(${grip.current.top - row.offsetTop}px)`;
  }
  useLayoutEffect(follow, [order]);

  // By step, not by position: two pointer moves may come before the list is drawn again.
  const move = (step: number, to: number) => setOrder((current) => (current[to] === step ? current : moveTo(current, current.indexOf(step), to)));

  const drag = usePointerDrag({
    onStart: (button) => {
      held.current = button.closest<HTMLElement>("[data-step]");
      held.current?.setAttribute("data-held", "");
    },
    onMove: (_, point, begin) => {
      const row = held.current;
      if (!row || !list.current) return;
      const listTop = list.current.getBoundingClientRect().top;
      if (!row.style.transform) grip.current.inRow = begin.y - listTop - row.offsetTop;
      grip.current.top = point.y - listTop - grip.current.inRow;
      follow();
      const rows = rowsOf(list.current);
      move(Number(row.dataset.step), targetIndex(rows, row, grip.current.top));
    },
    onEnd: () => {
      const row = held.current;
      held.current = null;
      row?.removeAttribute("data-held");
      if (row) settle(row);
    },
  });
  return { order, setOrder, move, list, drag };
}
