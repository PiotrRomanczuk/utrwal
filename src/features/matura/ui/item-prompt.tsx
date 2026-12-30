"use client";

import type { MaturaItemView } from "@/db/queries/matura";
import { countWords } from "../check";
export { sourceLabel } from "../labels";
import { Chip, GapSentence, TaskText, WordCounter } from "./task-text";

type Props = {
  item: MaturaItemView;
  answer: string;
  onAnswer: (value: string) => void;
  state: "typing" | "ok" | "bad";
  isLocked: boolean;
  inputId: string;
  /** After checking: the CKE answer, so the right option turns green and a wrong pick red. */
  expected?: string;
};

const INSTRUCTIONS: Record<string, string> = {
  transform: "Uzupełnij zdanie tak, by znaczyło to samo. Użyj podanego wyrazu bez zmiany formy.",
  wordform: "Utwórz od podanego wyrazu wyraz pasujący do luki.",
  gramm: "Użyj wyrazów w podanej kolejności. Możesz zmienić ich formę i dopisać inne wyrazy.",
  translate: "Przetłumacz wyróżniony fragment na angielski.",
  mc_text: "Wybierz odpowiedź, która pasuje do luki.",
  open_cloze: "Wpisz jeden wyraz.",
  lexset: "Wpisz jeden wyraz, który pasuje do wszystkich zdań.",
};

const LETTERS = ["A", "B", "C", "D"];


export function ItemPrompt({ item, answer, onAnswer, state, isLocked, inputId, expected }: Props) {
  const isChoice = item.format === "mc_text";
  const isBox = item.format === "wordform" && item.words.length > 1;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-[0.9375rem] text-ink-2">
        {INSTRUCTIONS[item.format]}
        {item.wordLimit ? ` Maksymalnie ${item.wordLimit} wyrazów.` : ""}
      </p>
      {item.sourceSentence ? <TaskText>{item.sourceSentence}</TaskText> : null}
      {item.keyword ? <div><Chip>{item.keyword}</Chip></div> : null}
      {isBox ? (
        <div className="flex flex-wrap gap-2" aria-label="Wyrazy w ramce">
          {item.words.map((word) => <Chip key={word} tone="word">{word}</Chip>)}
        </div>
      ) : null}
      {item.format === "gramm" ? (
        <div className="flex flex-wrap items-center gap-2" aria-label="Wyrazy w podanej kolejności">
          {item.words.map((word, index) => (
            <span key={word} className="inline-flex items-center gap-1 text-ink-2">
              <span className="font-mono text-[0.75rem]">{index + 1}</span>
              <Chip tone="word">{word}</Chip>
            </span>
          ))}
        </div>
      ) : null}
      <GapSentence
        stem={item.stem}
        fill={answer}
        state={state}
        before={
          item.format === "wordform" && !isBox ? <span className="mr-1"><Chip tone="word">({item.words[0]})</Chip></span>
          : item.format === "translate" ? <span className="mr-1"><Chip tone="pl">{item.plFragment}</Chip></span>
          : null
        }
      />
      {isChoice ? (
        <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Odpowiedzi">
          {item.words.map((option, index) => {
            const isPicked = answer === option;
            const tone = expected && option === expected ? "border-ok bg-ok-soft" : expected && isPicked ? "border-bad bg-bad-soft" : isPicked ? "border-accent bg-accent-soft" : "border-line bg-surface";
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={isPicked}
                disabled={isLocked}
                onClick={() => onAnswer(option)}
                className={`press flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-[1.5px] px-3 text-left font-reading text-[1.0625rem] disabled:cursor-default ${tone}`}
              >
                <span className="grid size-7 flex-none place-items-center rounded-sm border border-line-strong font-mono text-[0.8125rem]">{LETTERS[index]}</span>
                {option}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-[0.875rem] font-semibold">Twoja odpowiedź</label>
          <input
            id={inputId}
            value={answer}
            onChange={(event) => onAnswer(event.target.value)}
            readOnly={isLocked}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="wpisz brakujące wyrazy"
            className={`min-h-14 w-full rounded-md border-[1.5px] bg-surface px-4 font-reading text-task outline-none transition-colors duration-(--motion-fast) focus:border-accent ${state === "bad" ? "border-bad" : state === "ok" ? "border-ok" : "border-line-strong"}`}
          />
          <WordCounter count={countWords(answer)} limit={item.wordLimit} />
        </div>
      )}
    </div>
  );
}
