import type { ReactNode } from "react";
import { Lightbulb } from "lucide-react";

type Props = { hint: ReactNode; isShown: boolean; onShow: () => void; label?: string };

/** "Podpowiedź": a nudge on request; using it is recorded with the answer. */
export function HintButton({ hint, isShown, onShow, label = "Podpowiedź" }: Props) {
  return (
    <div aria-live="polite" className="min-h-7 text-[1.0625rem] text-ink-2">
      {isShown ? (
        <span className="inline-block animate-enter">Podpowiedź: {hint}</span>
      ) : (
        <button type="button" onClick={onShow} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-semibold underline underline-offset-4">
          <Lightbulb size={18} aria-hidden />
          {label}
        </button>
      )}
    </div>
  );
}
