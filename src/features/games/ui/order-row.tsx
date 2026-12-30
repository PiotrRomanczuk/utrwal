import { Check, GripVertical, RotateCcw } from "lucide-react";
import type { usePointerDrag } from "./use-pointer-drag";

export type OrderVerdict = { isInPlace: boolean; was: number };

type Props = {
  step: number;
  text: string;
  position: number;
  lang: string;
  isPicked: boolean;
  isDone: boolean;
  /** After "Sprawdź": where the student had put the step. Missing after "Nie wiem". */
  verdict: OrderVerdict | null;
  onPick: () => void;
  drag: ReturnType<typeof usePointerDrag>;
};

const verdictStyle = (verdict: OrderVerdict | null, isPicked: boolean) => {
  if (verdict) return verdict.isInPlace ? "border-ok bg-ok-soft" : "border-rev bg-rev-soft";
  return isPicked ? "border-accent bg-accent-soft shadow-lg" : "border-line-strong bg-surface";
};

/** One step. A mouse drags it from anywhere, a finger by the grip, so the page can still be scrolled. */
export function OrderRow({ step, text, position, lang, isPicked, isDone, verdict, onPick, drag }: Props) {
  return (
    <li data-step={step} className="group relative data-held:z-20">
      <button
        type="button"
        disabled={isDone}
        aria-pressed={isDone ? undefined : isPicked}
        onClick={onPick}
        {...drag}
        className={`flex min-h-14 w-full select-none items-center gap-3 rounded-[10px] border-2 py-2 pl-2.5 pr-1.5 text-left text-[1.0625rem] font-medium leading-snug text-ink transition-colors enabled:cursor-grab group-data-held:border-accent group-data-held:bg-accent-soft group-data-held:shadow-lg enabled:active:cursor-grabbing ${verdictStyle(verdict, isPicked)}`}
      >
        <span className={`grid size-8 flex-none place-items-center rounded-[6px] font-mono text-sm ${isPicked && !isDone ? "bg-accent text-accent-ink" : "border-[1.5px] border-line-strong text-ink-2"}`}>{position + 1}</span>
        <span lang={lang} className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          {text}
        </span>
        {verdict ? <VerdictTag {...verdict} /> : null}
        {isDone ? null : (
          <span data-grip aria-hidden className="grid size-11 flex-none touch-none place-items-center text-ink-2">
            <GripVertical size={20} />
          </span>
        )}
      </button>
    </li>
  );
}

function VerdictTag({ isInPlace, was }: OrderVerdict) {
  if (isInPlace) {
    return (
      <span className="flex animate-pop items-center gap-1.5 px-2 text-sm font-semibold text-ok">
        <Check size={18} strokeWidth={2.5} aria-hidden />
        <span className="max-sm:sr-only">Na miejscu</span>
      </span>
    );
  }
  return (
    <span className="flex flex-none items-center gap-1.5 px-2 text-sm font-semibold text-rev">
      <RotateCcw size={16} strokeWidth={2.5} aria-hidden />
      było {was + 1}
    </span>
  );
}
