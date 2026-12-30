"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { SpeakButton } from "@/components/ui/speak-button";

type Word = { id: string; en: string; pl: string; ipa: string | null };

export function VocabTable({ words }: { words: Word[] }) {
  // Covered by default: the student recalls the word first and taps a row to check.
  const [isCovered, setCovered] = useState(true);
  const [revealed, setRevealed] = useState<ReadonlySet<string>>(new Set());

  function toggleCover() {
    setCovered((value) => !value);
    setRevealed(new Set());
  }

  return (
    <section>
      <div className="section-title flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-h2">
          Słówka <span className="font-mono text-sm font-normal text-ink-2">{words.length}</span>
        </h2>
        <button type="button" aria-pressed={isCovered} onClick={toggleCover} className={buttonClass("secondary", "panel", "text-[0.9375rem]")}>
          {isCovered ? <Eye size={18} aria-hidden /> : <EyeOff size={18} aria-hidden />}
          {isCovered ? "Pokaż tłumaczenia" : "Zakryj tłumaczenia"}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] border-collapse">
          <thead>
            <tr>
              <th className="label-mono border-b border-line py-2.5 pr-3 text-left font-medium">EN</th>
              <th className="label-mono border-b border-line py-2.5 text-left font-medium">PL</th>
            </tr>
          </thead>
          <tbody>
            {words.map((word) => {
              const isShown = !isCovered || revealed.has(word.id);
              return (
                <tr key={word.id}>
                  <td lang="en" className="w-1/2 border-b border-line py-2.5 pr-3 font-semibold">
                    {word.en}
                    <SpeakButton text={word.en} where="vocab" size={16} className="-my-2 ml-1 size-8 align-middle" />
                    {word.ipa ? <span className="ml-2 inline-block whitespace-nowrap font-normal text-ink-2">{word.ipa}</span> : null}
                  </td>
                  <td className="border-b border-line py-1.5">
                    {isShown ? (
                      word.pl
                    ) : (
                      <button
                        type="button"
                        onClick={() => setRevealed((current) => new Set(current).add(word.id))}
                        className="flex min-h-9 w-full max-w-[180px] cursor-pointer items-center rounded-[6px] border-[1.5px] border-dashed border-line-strong bg-sunken px-2.5 text-[0.8125rem] text-ink-2"
                      >
                        pokaż
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
