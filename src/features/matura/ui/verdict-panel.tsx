import type { ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { CheckResult } from "../check";

const TITLES = { ok: "Dobrze.", spelling: "Dobrze – ✓ ort.", bad: "Źle.", over: "Za dużo wyrazów." } as const;

export function nationalLine(nationalPct: number | null, sheet: string | null): string | null {
  if (nationalPct === null || !sheet) return null;
  return `To zadanie rozwiązało ${nationalPct}% zdających w ${sheet.slice(0, 4)}.`;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 border-l-0">
      <span className="label-mono pt-0.5">{label}</span>
      <div className="border-l border-line pl-3">{children}</div>
    </div>
  );
}

type Props = { result: CheckResult; given: string; nationalPct: number | null; sheet: string | null; children?: ReactNode };

/**
 * Verdict in CKE terms. The wrong answer is shown as plain text with a label, never struck through:
 * crossed-out words are hard to read with dyslexia.
 */
export function VerdictPanel({ result, given, nationalPct, sheet, children }: Props) {
  const isPassing = result.verdict === "ok" || result.verdict === "spelling";
  const national = nationalLine(nationalPct, sheet);
  return (
    <div role="status" className={`flex animate-enter flex-col gap-3.5 rounded-lg border-[1.5px] bg-surface p-4 ${isPassing ? "border-ok" : "border-bad"}`}>
      <div className="flex items-center gap-2.5">
        <span className={`grid size-8 animate-pop place-items-center rounded-full [animation-delay:var(--motion-fast)] ${isPassing ? "bg-ok-soft text-ok" : "bg-bad-soft text-bad"}`}>
          {isPassing ? <Check size={18} strokeWidth={3} aria-hidden /> : <X size={18} strokeWidth={3} aria-hidden />}
        </span>
        <strong className="font-display text-xl font-bold">{TITLES[result.verdict]}</strong>
      </div>
      <div className="stagger-enter flex flex-col gap-2.5 text-[0.9375rem]">
        {result.verdict !== "ok" ? (
          <Row label="Ty">
            <span className={`font-reading text-[1.0625rem] ${isPassing ? "text-ink" : "text-bad"}`}>{given || "—"}</span>
          </Row>
        ) : null}
        <Row label="CKE">
          <strong className="font-reading text-[1.0625rem]">{result.expected}</strong>
        </Row>
        {result.reason && result.reason !== result.rule ? <Row label="Dlaczego">{result.reason}</Row> : null}
        {result.rule ? (
          <Row label="Reguła">
            <span className="whitespace-pre-line">{result.rule}</span>
          </Row>
        ) : null}
        {national ? (
          <Row label="Polska">
            {national}
            <span className="mt-1.5 block h-1.5 w-full max-w-[240px] overflow-hidden rounded-full bg-line">
              <span className="block h-full origin-left animate-grow bg-ink-2 [animation-delay:var(--motion-base)]" style={{ width: `${nationalPct}%` }} />
            </span>
          </Row>
        ) : null}
      </div>
      {children}
    </div>
  );
}
