"use client";

import { useState } from "react";
import { Braces } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { lessonImport, type LessonImport } from "@/features/lessons/lesson-schema";

const PLACEHOLDER = '{ "lessonDate": "2026-10-07", "title": "…", "notesMd": "…", "items": [{ "kind": "word", "en": "batch", "pl": "partia" }], "exercises": [], "tasks": [] }';

export function JsonImport({ onImport }: { onImport: (payload: LessonImport) => void }) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState<{ isError: boolean; text: string } | null>(null);

  function load() {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      setMessage({ isError: true, text: "To nie jest poprawny JSON. Sprawdź nawiasy i przecinki." });
      return;
    }
    const parsed = lessonImport.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setMessage({ isError: true, text: `Pole „${issue.path.join(".")}”: ${issue.message}` });
      return;
    }
    onImport(parsed.data);
    setText("");
    setMessage({ isError: false, text: "Wczytano do formularza. Sprawdź i zapisz." });
  }

  return (
    <details className="rounded-lg border-[1.5px] border-dashed border-line-strong px-4 py-3 [&[open]]:pb-4">
      <summary className="flex cursor-pointer items-center gap-2 font-semibold">
        <Braces size={18} aria-hidden />
        Wklej JSON z transkryptu
        <span className="text-[0.8125rem] font-normal text-ink-2">uzupełnia puste pola</span>
      </summary>
      <div className="mt-2.5 flex flex-col gap-2.5">
      <textarea
        id="json-import"
        aria-label="JSON z transkryptu"
        value={text}
        placeholder={PLACEHOLDER}
        onChange={(event) => setText(event.target.value)}
        rows={3}
        className="w-full resize-y rounded-md border-[1.5px] border-line bg-sunken px-3 py-2.5 font-mono text-[0.8125rem] leading-[1.5]"
      />
      <div className="flex flex-wrap items-center gap-2.5">
        <button type="button" disabled={!text.trim()} onClick={load} className={buttonClass("secondary", "panel")}>
          Wczytaj do formularza
        </button>
        <span role="status" className={`text-[0.8125rem] ${message?.isError ? "font-medium text-bad" : "text-ink-2"}`}>
          {message?.text ?? "Uzupełni puste pola. Niczego nie publikuje."}
        </span>
      </div>
      </div>
    </details>
  );
}
