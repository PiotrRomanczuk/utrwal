"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { TEST_HREF } from "@/features/landing/site";

const OPTIONS = ["have seen", "saw", "was seeing", "see"] as const;
const ANSWER = "saw";

/** One sample question to click before the real test; nothing is sent anywhere. */
export function QuestionPreview() {
  const [picked, setPicked] = useState<string | null>(null);
  const isRight = picked === ANSWER;
  return (
    <div className="relative rotate-[0.6deg]">
      <div aria-hidden className="absolute inset-0 translate-x-2 translate-y-2 rounded-lg border-[1.5px] border-line bg-sunken" />
      <div className="relative flex flex-col gap-4 rounded-lg border-[1.5px] border-line-strong bg-surface py-5 pr-5 pl-9">
        <div aria-hidden className="absolute top-0 bottom-0 left-6 w-px bg-margin" />
        <span className="label-mono">Przykładowe pytanie</span>
        <p lang="en" className="font-display text-h2 font-bold">
          I ___ this film last week.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {OPTIONS.map((option) => {
            const tone =
              picked === null ? "border-line-strong" : option === ANSWER ? "border-ok bg-ok-soft" : option === picked ? "border-bad bg-bad-soft" : "border-line opacity-60";
            return (
              <button
                key={option}
                type="button"
                lang="en"
                disabled={picked !== null}
                aria-pressed={picked === option}
                onClick={() => setPicked(option)}
                className={`press min-h-12 rounded-md border-[1.5px] px-3 font-semibold ${tone} ${picked === null ? "cursor-pointer bg-surface" : ""}`}
              >
                {option}
              </button>
            );
          })}
        </div>
        {picked ? (
          <div role="status" className="flex flex-col gap-3">
            <p className="text-small text-pretty">
              {isRight ? "Dobrze. " : "Prawie wszyscy się tu wahają. "}
              <span lang="en" className="font-semibold">Last week</span> to zamknięta przeszłość, więc zwykłe{" "}
              <strong lang="en">saw</strong> (past simple).
            </p>
            <Link href={TEST_HREF} className={buttonClass("primary", "student", "self-start")}>
              Zacznij test · 3 min
            </Link>
          </div>
        ) : (
          <p className="text-small text-ink-2">Kliknij odpowiedź.</p>
        )}
      </div>
    </div>
  );
}
