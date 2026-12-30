"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Copy, Link2, RotateCcw } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { regenerateAccessToken } from "@/features/students/actions";

/** Header button: the student's secret link with copy and revoke, folded away because it is needed rarely. */
export function SecretLink({ studentId, url }: { studentId: string; url: string }) {
  const [copyLabel, setCopyLabel] = useState("Kopiuj");
  const [isConfirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyLabel("Skopiowano");
    } catch {
      setCopyLabel("Zaznacz i skopiuj ręcznie");
    }
  }

  function regenerate() {
    startTransition(async () => {
      await regenerateAccessToken(studentId);
      setConfirming(false);
      setCopyLabel("Kopiuj");
    });
  }

  return (
    <details className="group relative">
      <summary className={`${buttonClass("secondary", "panel")} list-none [&::-webkit-details-marker]:hidden`}>
        <Link2 size={18} aria-hidden />
        Link ucznia
        <ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 z-20 mt-2 flex w-[min(560px,calc(100vw-40px))] flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-[0_12px_32px_rgb(0_0_0/0.14)]">
        <div className="flex flex-wrap gap-2">
          <div data-testid="student-link" className="flex min-h-11 min-w-0 flex-[1_1_260px] items-center overflow-x-auto whitespace-nowrap rounded-md border border-line bg-sunken px-3 font-mono text-sm">
            {url}
          </div>
          <button type="button" onClick={copy} className={buttonClass("secondary", "panel")}>
            <Copy size={18} aria-hidden />
            {copyLabel}
          </button>
          {isConfirming ? (
            <>
              <button type="button" disabled={isPending} onClick={regenerate} className={buttonClass("danger", "panel")}>
                Tak, unieważnij stary link
              </button>
              <button type="button" onClick={() => setConfirming(false)} className={buttonClass("text", "panel")}>
                Anuluj
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className={buttonClass("danger", "panel")}>
              <RotateCcw size={18} aria-hidden />
              Unieważnij i wygeneruj nowy
            </button>
          )}
        </div>
        <div className="text-[0.8125rem] text-ink-2">Stary link przestaje działać od razu. Nowy trzeba wysłać uczniowi i rodzicowi.</div>
      </div>
    </details>
  );
}
