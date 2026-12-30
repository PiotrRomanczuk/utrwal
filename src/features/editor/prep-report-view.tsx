import { Check, X } from "lucide-react";
import { PREP_CHECK_IDS, PREP_CHECK_LABELS, parsePrepReport, type PrepStatus } from "@/features/lessons/prep-report";
import { formatActivity } from "@/lib/dates";

const STATUS_LABELS: Record<PrepStatus, string> = {
  none: "bez nocnego przygotowania",
  generating: "przygotowuje się",
  ready: "gotowa",
  failed: "nie przeszła sprawdzeń",
};

/** Compact, read-only checks A–D of the nightly preparation. */
export function PrepReportView({ status, report: raw }: { status: PrepStatus; report: unknown }) {
  const report = parsePrepReport(raw);
  return (
    <div aria-label="Raport przygotowania" className="flex flex-col gap-2 rounded-md border border-line bg-sunken px-4 py-3 text-[0.875rem]">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-semibold">Przygotowanie: {STATUS_LABELS[status]}</span>
        {report ? (
          <span className="font-mono text-xs text-ink-2">
            {formatActivity(new Date(report.generatedAt))} · próby: {report.attempts} · {report.models.writer} / {report.models.solver} / {report.models.reviewer}
          </span>
        ) : null}
      </div>
      {report ? (
        <ul className="grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
          {PREP_CHECK_IDS.map((id) => {
            const check = report.checks[id];
            return (
              <li key={id} className="flex min-w-0 items-start gap-2">
                {check.ok ? <Check size={16} className="mt-0.5 flex-none text-ok" aria-label="zaliczone" /> : <X size={16} className="mt-0.5 flex-none text-bad" aria-label="niezaliczone" />}
                <span className="min-w-0">
                  <span className="font-semibold">
                    {id} {PREP_CHECK_LABELS[id]}:
                  </span>{" "}
                  {check.summary}
                  {check.details.length ? (
                    <details className="text-ink-2">
                      <summary className="cursor-pointer text-xs">szczegóły ({check.details.length})</summary>
                      <ul className="list-disc pl-5 text-xs">
                        {check.details.map((detail, index) => (
                          <li key={index}>{detail}</li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <span className="text-ink-2">Brak raportu A–D.</span>
      )}
    </div>
  );
}
