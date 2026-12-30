"use client";

import { createContext, useContext, type ReactNode } from "react";

/** Number of the question on screen, so its parts can enter again when it changes. */
export const QuestionNumber = createContext(0);

/**
 * Part of a question that slides in with every new one (it remounts). Never put a typed field inside:
 * remounting it closes the keyboard on a phone.
 */
export function QuestionEnter({ children, className = "animate-enter" }: { children: ReactNode; className?: string }) {
  return (
    <div key={useContext(QuestionNumber)} className={className}>
      {children}
    </div>
  );
}

/** Words of the topic inside the app's own text, so a screen reader switches voice. */
export function InLang({ lang, children }: { lang: string; children: ReactNode }) {
  return <span lang={lang}>{children}</span>;
}

type PromptProps = { label: string; children: ReactNode; hint?: string | null; /** Language of the word or sentence itself. */ lang?: string; /** The parent already moves it (a flashcard), so it must not enter on its own. */ isStill?: boolean };

export function Prompt({ label, children, hint, lang, isStill = false }: PromptProps) {
  const content = (
    <>
      <div className="label-mono text-[0.8125rem]">{label}</div>
      <div lang={lang} className="mt-2 font-display text-[clamp(1.75rem,8vw,3rem)] font-extrabold leading-none tracking-[-0.03em] [overflow-wrap:anywhere]">
        {children}
      </div>
      {hint ? <div className="mt-2 text-[1.0625rem] text-ink-2">{hint}</div> : null}
    </>
  );
  return isStill ? <div>{content}</div> : <QuestionEnter>{content}</QuestionEnter>;
}
