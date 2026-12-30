import { useRef, type RefObject } from "react";

const STEP: Record<string, { x: number; y: number }> = {
  ArrowRight: { x: 1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowDown: { x: 0, y: 1 },
  ArrowUp: { x: 0, y: -1 },
};

/** The closest button above or below: rows first, then the nearest column. */
function nearestInColumn(from: DOMRect, buttons: HTMLButtonElement[], direction: number): HTMLButtonElement | undefined {
  const middle = from.left + from.width / 2;
  const cost = (box: DOMRect) => Math.abs(box.top - from.top) * 10 + Math.abs(box.left + box.width / 2 - middle);
  return buttons
    .map((button) => ({ button, box: button.getBoundingClientRect() }))
    .filter(({ box }) => (box.top - from.top) * direction > from.height / 2)
    .sort((a, b) => cost(a.box) - cost(b.box))[0]?.button;
}

/**
 * Arrow keys walk through the enabled buttons of a board, however many columns it has.
 * The last button is remembered: a used tile is disabled and loses focus, yet the walk goes on from there.
 */
export function useArrowFocus(board: RefObject<HTMLElement | null>): (key: string) => boolean {
  const last = useRef<HTMLElement | null>(null);
  return (key) => {
    const step = STEP[key];
    if (!step || !board.current) return false;
    const buttons = [...board.current.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
    const focused = document.activeElement;
    const from = focused instanceof HTMLElement && board.current.contains(focused) ? focused : last.current;
    let next: HTMLButtonElement | undefined = buttons[0];
    if (from?.isConnected) {
      const isAfter = (button: HTMLElement) => Boolean(from.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (step.y) next = nearestInColumn(from.getBoundingClientRect(), buttons, step.y);
      // Past the last button the walk starts again, so a board with few cards left has no dead end.
      else if (step.x > 0) next = buttons.find(isAfter) ?? buttons[0];
      else next = buttons.findLast((button) => button !== from && !isAfter(button)) ?? buttons.at(-1);
    }
    next?.focus();
    if (next) last.current = next;
    return true;
  };
}
