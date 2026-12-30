import { useEffect, useRef, type MouseEvent, type PointerEvent as ReactPointerEvent } from "react";

export type DragPoint = { x: number; y: number };
export type DragHandlers = {
  onStart?: (element: HTMLElement) => void;
  onMove: (element: HTMLElement, point: DragPoint, start: DragPoint) => void;
  /** `point` is null when the drag was cancelled (Escape, a phone call, a second finger). */
  onEnd: (element: HTMLElement, point: DragPoint | null) => void;
};

/** A press that moves less than this is a click. */
const THRESHOLD = 6;

/**
 * Dragging with a mouse, a trackpad or a finger. Spread the returned props on the dragged button.
 * Its click still works, and the click that ends a drag is swallowed. A finger drags only what has `touch-none`.
 */
export function usePointerDrag(handlers: DragHandlers) {
  const latest = useRef(handlers);
  const active = useRef<AbortController | null>(null);
  const wasDragged = useRef(false);
  useEffect(() => {
    latest.current = handlers;
  });
  useEffect(() => () => active.current?.abort(), []);

  function onPointerDown(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    if (event.pointerType === "touch" && !(event.target as Element).closest(".touch-none")) return;
    const element = event.currentTarget;
    const { pointerId, clientX, clientY } = event;
    const start = { x: clientX, y: clientY };
    let isDragging = false;
    wasDragged.current = false;
    active.current?.abort();
    const listeners = new AbortController();
    active.current = listeners;

    function finish(point: DragPoint | null) {
      listeners.abort();
      if (isDragging) latest.current.onEnd(element, point);
    }
    function move(moved: PointerEvent) {
      if (moved.pointerId !== pointerId) return;
      const point = { x: moved.clientX, y: moved.clientY };
      if (!isDragging) {
        if (Math.hypot(point.x - start.x, point.y - start.y) < THRESHOLD) return;
        isDragging = true;
        wasDragged.current = true;
        latest.current.onStart?.(element);
      }
      latest.current.onMove(element, point, start);
    }
    const options = { signal: listeners.signal };
    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", (up) => up.pointerId === pointerId && finish({ x: up.clientX, y: up.clientY }), options);
    window.addEventListener("pointercancel", () => finish(null), options);
    window.addEventListener("keydown", (key) => key.key === "Escape" && finish(null), options);
  }

  function onClickCapture(event: MouseEvent) {
    // A keyboard click has no pointer behind it (detail 0), so it is never the end of a drag.
    if (!wasDragged.current || event.detail === 0) return;
    wasDragged.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return { onPointerDown, onClickCapture };
}

/** Lets go of a dragged element: it glides from where it was dropped to where it belongs. */
export function settle(element: HTMLElement) {
  const from = element.style.transform;
  element.style.transform = "";
  if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  element.animate?.([{ transform: from }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
}
