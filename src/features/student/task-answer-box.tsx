"use client";

import { useState } from "react";
import { PenLine } from "lucide-react";
import { MAX_ANSWER_LENGTH } from "@/features/practice/task-answer";

type Props = { answer: string | null; onSend: (text: string) => void };

/** Inline writing space for a task without a game: a button, then a big textarea, then the sent text with "Edytuj". */
export function TaskAnswerBox({ answer, onSend }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(answer ?? "");
  const canSend = draft.trim().length > 0;
  const buttonClass = "flex min-h-11 items-center gap-1.5 rounded-md px-3 text-small font-semibold";

  function send() {
    if (!canSend) return;
    onSend(draft.trim());
    setIsOpen(false);
  }

  if (isOpen) {
    return (
      <div className="flex w-full flex-col gap-2.5 pb-4 pl-0 sm:pl-9.5">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_ANSWER_LENGTH}
          rows={6}
          autoFocus
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          aria-label="Twoja odpowiedź"
          placeholder="Pisz tutaj. Błędy nie szkodzą."
          className="w-full rounded-md border-2 border-line-strong bg-surface p-3 text-lg leading-[1.6] focus:border-accent focus:outline-none"
        />
        <div className="flex gap-2">
          <button type="button" onClick={send} disabled={!canSend} className={`${buttonClass} bg-accent text-accent-ink disabled:opacity-50`}>
            Wyślij
          </button>
          <button type="button" onClick={() => setIsOpen(false)} className={`${buttonClass} text-ink-2`}>
            Anuluj
          </button>
        </div>
      </div>
    );
  }

  if (answer) {
    return (
      <div className="flex w-full flex-col gap-2 pb-4 pl-0 sm:pl-9.5">
        <p className="whitespace-pre-wrap rounded-md bg-accent-soft p-3 text-lg leading-[1.6]">{answer}</p>
        <button type="button" onClick={() => setIsOpen(true)} className={`${buttonClass} self-start text-accent`}>
          <PenLine size={16} aria-hidden />
          Edytuj
        </button>
      </div>
    );
  }

  return (
    <button type="button" onClick={() => setIsOpen(true)} className={`${buttonClass} mb-3 ml-9.5 bg-accent-soft text-accent sm:mb-0 sm:ml-0`}>
      <PenLine size={16} aria-hidden />
      Napisz odpowiedź
    </button>
  );
}
