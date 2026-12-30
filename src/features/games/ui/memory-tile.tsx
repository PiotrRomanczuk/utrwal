import { Check } from "lucide-react";

export type TileState = "closed" | "open" | "wrong" | "matched";

const faceClass = "flex flex-col items-center justify-center gap-1 rounded-lg border-[1.5px] p-2 backface-hidden [grid-area:1/1]";

const frontStyles: Record<TileState, string> = {
  closed: "border-line bg-surface",
  open: "border-accent bg-surface",
  wrong: "border-bad bg-bad-soft",
  matched: "border-ok bg-ok-soft",
};

/**
 * The face turned away is also made invisible once the card stands on its edge (an eighth of the time: ease-out-soft starts fast).
 * `backface-hidden` alone shows the answers in mirror writing where the browser draws without 3D layers.
 */
const coverMotion = "[transition:visibility_0s_calc(var(--motion-slow)/8)]";
const textMotion = "[transition:visibility_0s_calc(var(--motion-slow)/8),background-color_var(--motion-base),border-color_var(--motion-base)]";

/** The verdict waits until the second card has turned, otherwise the shake would hide what is on it. */
const verdictMotion: Record<TileState, string> = {
  closed: "",
  open: "",
  wrong: "animate-shake [animation-delay:var(--motion-slow)]",
  matched: "animate-pop [animation-delay:var(--motion-slow)]",
};

type Props = { text: string; lang: string; state: TileState; onFlip: () => void };

/**
 * One card that turns over in 3D. Both faces share a grid cell, so the row keeps its height when it opens.
 * The text stays in the DOM to turn back with the card; the button's label is what a screen reader hears.
 */
export function MemoryTile({ text, lang, state, onFlip }: Props) {
  const isOpen = state !== "closed";
  return (
    <button
      type="button"
      lang={isOpen ? lang : undefined}
      aria-label={isOpen ? text : "Zakryta karta"}
      disabled={state === "matched"}
      onClick={onFlip}
      className={`grid min-h-[88px] rounded-lg text-center text-[0.9375rem] lg:min-h-[150px] lg:text-lg font-medium leading-tight perspective-[800px] [overflow-wrap:anywhere] enabled:cursor-pointer ${verdictMotion[state]}`}
    >
      <span aria-hidden className={`grid transition-transform duration-(--motion-slow) ease-out-soft transform-3d ${isOpen ? "rotate-y-180" : ""}`}>
        <span className={`${faceClass} ${coverMotion} border-line bg-sunken font-mono text-ink-2 ${isOpen ? "invisible" : ""}`}>?</span>
        <span className={`${faceClass} ${textMotion} rotate-y-180 ${frontStyles[state]} ${isOpen ? "" : "invisible"}`}>
          {text}
          {state === "matched" ? <Check size={16} strokeWidth={3} /> : null}
        </span>
      </span>
    </button>
  );
}
