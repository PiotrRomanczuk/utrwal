import { useEffect, useRef } from "react";

/** Gets the pressed key; returns true when it was used, so the browser does nothing else with it. */
export type KeyHandler = (key: string) => boolean;

const isTyping = (target: Element) => target.closest("input, textarea, select, [contenteditable=true]") !== null;
/** A focused button or link already reacts to Enter and Space on its own. */
const isActivation = (key: string, target: Element) => (key === "Enter" || key === " ") && target.closest("button:not([disabled]), a[href], summary") !== null;

/**
 * Keyboard play on a computer: listens on the whole window, so nothing has to be focused first.
 * Stays out of the way of typing, open dialogs and browser shortcuts (Alt is allowed: Polish letters need it).
 */
export function useGameKeys(onKey?: KeyHandler) {
  const latest = useRef(onKey);
  useEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    function listen(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey) return;
      const target = event.target instanceof Element ? event.target : document.body;
      if (isTyping(target) || isActivation(event.key, target) || document.querySelector("dialog[open]")) return;
      if (latest.current?.(event.key)) event.preventDefault();
    }
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
}

/** Position of the option a key stands for: "1" or its label ("a" for "A", "b" for "BI"). -1 when it is none of them. */
export function optionIndex(key: string, labels: readonly string[]): number {
  if (/^[1-9]$/.test(key)) return Number(key) <= labels.length ? Number(key) - 1 : -1;
  return key.length === 1 ? labels.findIndex((label) => label.charAt(0).toLowerCase() === key.toLowerCase()) : -1;
}
