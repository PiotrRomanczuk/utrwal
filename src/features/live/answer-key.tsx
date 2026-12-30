"use client";

import { useEffect, useMemo, useState } from "react";
import { KeyRound } from "lucide-react";
import { getLiveAnswerKey, type AnswerKeyRow } from "./actions";
import { liveItemIds } from "./snapshot";

/** The right answer next to what she is typing, so the teacher does not have to solve the task too. */
export function AnswerKey({ html }: { html: string | undefined }) {
  const ids = liveItemIds(html);
  const idsKey = ids.join(",");
  const [rows, setRows] = useState<AnswerKeyRow[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const wanted = idsKey ? idsKey.split(",") : [];
    // Only refetch when the set of tasks on her screen changes, not on every keystroke snapshot.
    void (wanted.length ? getLiveAnswerKey(wanted) : Promise.resolve([])).then((found) => {
      if (isCurrent) setRows(found);
    });
    return () => {
      isCurrent = false;
    };
  }, [idsKey]);

  const ordered = useMemo(() => {
    const order = idsKey.split(",");
    return [...rows].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  }, [rows, idsKey]);
  if (!ids.length || !ordered.length) return null;

  return (
    <section aria-label="Klucz odpowiedzi" className="flex flex-col gap-2 rounded-lg border-[1.5px] border-ok bg-ok-soft px-4 py-3 text-[0.9375rem]">
      <h2 className="flex items-center gap-2 font-semibold text-ok">
        <KeyRound size={18} aria-hidden />
        Klucz CKE (widzisz tylko Ty)
      </h2>
      {ordered.map((row) => (
        <div key={row.id} className="grid grid-cols-[52px_minmax(0,1fr)] gap-3">
          <span className="font-mono text-[0.8125rem] text-ink-2">{row.number ?? "—"}</span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <strong className="font-mono font-semibold text-ink [overflow-wrap:anywhere]">{row.accepted.join(" / ")}</strong>
            {row.rule ? <span className="text-[0.875rem] text-ink-2">{row.rule}</span> : null}
          </div>
        </div>
      ))}
    </section>
  );
}
