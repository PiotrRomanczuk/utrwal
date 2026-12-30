"use client";

import { useState } from "react";
import { Copy, Mail, NotebookText } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { trackReportSent } from "@/features/events/actions";

/** Weekly summary for a parent: the teacher reads, edits and sends it from their own mail. */
type Props = { studentId: string; subject: string; initialBody: string };

export function ParentReport({ studentId, subject, initialBody }: Props) {
  const [body, setBody] = useState(initialBody);
  const [copyLabel, setCopyLabel] = useState("Kopiuj");

  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      setCopyLabel("Skopiowano");
      void trackReportSent(studentId, "copy").catch(() => undefined);
    } catch {
      setCopyLabel("Zaznacz i skopiuj ręcznie");
    }
  }

  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface px-5 py-[18px]">
      <div className="flex items-center gap-2 font-semibold">
        <NotebookText size={18} aria-hidden />
        Raport dla rodzica · ostatnie 7 dni
      </div>
      <div className="text-sm text-ink-2">Temat: {subject}</div>
      <label className="sr-only" htmlFor="parent-report">
        Treść raportu
      </label>
      <textarea
        id="parent-report"
        value={body}
        onChange={(event) => {
          setBody(event.target.value);
          setCopyLabel("Kopiuj");
        }}
        rows={14}
        className="w-full rounded-md border-[1.5px] border-line-strong bg-sunken p-3 font-mono text-sm leading-[1.5]"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={buttonClass("secondary", "panel")}>
          <Copy size={18} aria-hidden />
          {copyLabel}
        </button>
        <a href={mailto} onClick={() => void trackReportSent(studentId, "mail").catch(() => undefined)} className={buttonClass("primary", "panel")}>
          <Mail size={18} aria-hidden />
          Otwórz w poczcie
        </a>
      </div>
    </section>
  );
}
