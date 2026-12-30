import { buttonClass } from "@/components/ui/button";
import type { BugReportRow } from "@/db/queries/bug-reports";
import { toWarsawLocal } from "@/features/social/schedule";
import { deleteBugReport, setBugReportStatus } from "./actions";

const who = (report: BugReportRow) => (report.reporter === "teacher" ? "Ty (panel)" : (report.firstName ?? "Usunięty uczeń"));

/** One report in the teacher's list: who, when, where, what they wrote, and the screenshots. */
export function ReportCard({ report }: { report: BugReportRow }) {
  const isNew = report.status === "new";
  const toggle = setBugReportStatus.bind(null, report.id, isNew ? "done" : "new");
  const remove = deleteBugReport.bind(null, report.id);
  const shots = Array.from({ length: report.imageCount }, (_, i) => `/api/bug-reports/${report.id}/${i + 1}`);

  return (
    <article className="flex flex-col gap-3 rounded-lg border-[1.5px] border-line bg-surface p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="font-semibold">{who(report)}</div>
        <div className="font-mono text-xs text-ink-2">{toWarsawLocal(report.createdAt).replace("T", " ")}</div>
      </header>
      <div className="break-all font-mono text-xs text-ink-2">{report.pagePath}</div>
      {report.description ? <p className="whitespace-pre-wrap">{report.description}</p> : <p className="text-ink-2">(bez opisu)</p>}
      {shots.length ? (
        <div className="flex flex-wrap gap-2">
          {shots.map((src, i) => (
            <a key={src} href={src} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- private image behind the teacher session */}
              <img src={src} alt={`Zrzut ekranu ${i + 1}`} loading="lazy" className="h-40 w-auto rounded-md border border-line object-cover" />
            </a>
          ))}
        </div>
      ) : null}
      <details className="text-xs text-ink-2">
        <summary className="cursor-pointer">Urządzenie</summary>
        <div className="mt-1 font-mono">{report.viewport}</div>
        <div className="font-mono break-all">{report.userAgent}</div>
      </details>
      <div className="flex flex-wrap gap-2">
        <form action={toggle}>
          <button type="submit" className={buttonClass(isNew ? "primary" : "secondary")}>
            {isNew ? "Załatwione" : "Otwórz ponownie"}
          </button>
        </form>
        {isNew ? null : (
          <form action={remove}>
            <button type="submit" className={buttonClass("danger")}>
              Usuń
            </button>
          </form>
        )}
      </div>
    </article>
  );
}
