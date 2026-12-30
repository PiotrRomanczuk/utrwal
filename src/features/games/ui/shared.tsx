import { Check, X } from "lucide-react";
import type { Subject } from "../subject";
import type { RoundContext } from "./use-round";

export type SummaryProps = {
  title: string;
  pickerHref: string;
  backHref: string;
  backLabel: string;
  /** Game URL (with its scope) whose mistakes can be retried; the summary only notes "od jutra" (retry lock, FB-7). */
  retryHref?: string;
  /** Daily review: the next stage replaces "Jeszcze raz". */
  next?: { href: string; label: string };
  /** Replaces the spaced-repetition note where nothing is saved (public verbs game). */
  note?: string;
};
export type GameProps = {
  /** Languages and wording of the topic being practised. */
  subject: Subject;
  ctx: RoundContext;
  exitHref: string;
  summary: SummaryProps;
  /** Spelling slips are accepted (dyslexia adjustment), as in the matura check. */
  hasDyslexia?: boolean;
};

export type OptionState = "default" | "selected" | "ok" | "bad" | "dim";

const optionStyles: Record<OptionState, string> = {
  default: "border-line bg-surface",
  selected: "border-accent bg-accent-soft",
  ok: "border-ok bg-ok-soft",
  bad: "border-bad bg-bad-soft",
  dim: "border-line bg-surface opacity-70",
};

/** Only the verdict moves: a small pop for the right answer, a shake for the wrong pick. */
const optionMotion: Partial<Record<OptionState, string>> = { ok: "animate-pop", bad: "animate-shake" };

/** Icon and word next to the answer. In a narrow column on a phone only the icon shows, in the corner, so the word is not squeezed. */
function VerdictTag({ isOk, word, isCompact }: { isOk: boolean; word: string; isCompact: boolean }) {
  const Icon = isOk ? Check : X;
  return (
    <span className={`flex items-center gap-1.5 text-sm font-semibold ${isOk ? "text-ok" : "text-bad"} ${isCompact ? "max-sm:absolute max-sm:right-0.5 max-sm:top-0.5" : ""}`}>
      <Icon size={20} strokeWidth={2.5} aria-hidden className={isCompact ? "max-sm:size-4" : ""} />
      <span className={isCompact ? "max-sm:sr-only" : ""}>{word}</span>
    </span>
  );
}

type OptionProps = {
  text: string;
  /** Language of the text, so the browser can hyphenate long words instead of cutting them. */
  lang?: string;
  state: OptionState;
  keyLabel?: string;
  /** Key that picks this option; shown only on a computer. */
  shortcut?: string;
  tag?: string;
  /** Half-width answers (matching): the verdict keeps to the corner on a phone. */
  isCompact?: boolean;
  isDisabled?: boolean;
  /** Toggle buttons (the word picked in matching) say whether they are on; plain answers leave it out. */
  isPressed?: boolean;
  onClick: () => void;
};

/** Answer row used by quiz, flashcards and matching. State is shown by icon + word, not colour alone. */
export function AnswerOption({ text, lang, state, keyLabel, shortcut, tag, isCompact = false, isDisabled, isPressed, onClick }: OptionProps) {
  const isSelected = state === "selected";
  const longestWord = Math.max(...text.split(/\s+/).map((part) => part.length));
  const textSize = longestWord > 12 ? "text-[0.9375rem]" : "text-lg";
  return (
    <button
      type="button"
      disabled={isDisabled}
      aria-pressed={isPressed}
      aria-keyshortcuts={shortcut}
      onClick={onClick}
      className={`press relative flex min-h-[60px] w-full items-center gap-3.5 rounded-[10px] border-2 py-2 pl-2.5 pr-4 text-left font-medium text-ink enabled:cursor-pointer ${textSize} ${optionStyles[state]} ${optionMotion[state] ?? ""}`}
    >
      {keyLabel ? (
        <span
          className={`grid size-8 flex-none place-items-center rounded-[6px] font-mono text-sm ${
            isSelected ? "bg-accent text-accent-ink" : "border-[1.5px] border-line-strong text-ink-2"
          }`}
        >
          {keyLabel}
        </span>
      ) : null}
      {shortcut ? (
        <span aria-hidden className="hidden size-7 flex-none place-items-center rounded-[6px] border border-line-strong font-mono text-xs text-ink-2 [@media(pointer:fine)_and_(min-width:64rem)]:grid">
          {shortcut}
        </span>
      ) : null}
      <span lang={lang} className="flex-1 break-words hyphens-auto [overflow-wrap:anywhere]">
        {text}
      </span>
      {state === "ok" ? <VerdictTag isOk word={tag ?? "Dobrze"} isCompact={isCompact} /> : null}
      {state === "bad" ? <VerdictTag isOk={false} word={tag ?? "Twój wybór"} isCompact={isCompact} /> : null}
    </button>
  );
}

export const fieldClass =
  "min-h-12 w-full rounded-md border-[1.5px] border-line-strong bg-surface px-3 text-[1.0625rem] text-ink focus:border-focus focus:shadow-[0_0_0_3px_var(--accent-soft)] focus:outline-none";

/** Verdict on a typed field: colour plus pop or shake, same border width so nothing jumps. Leave `null` before the answer and after "Nie wiem". */
export function fieldVerdictClass(isCorrect: boolean | null | undefined): string {
  if (isCorrect === null || isCorrect === undefined) return "";
  return isCorrect ? "!border-ok animate-pop" : "!border-bad animate-shake";
}
