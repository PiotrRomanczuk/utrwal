import { EmptyState } from "@/components/ui/empty-state";
import { listBugReports } from "@/db/queries/bug-reports";
import { ReportCard } from "@/features/bug-reports/report-card";
import { requireTeacher } from "@/lib/session";

export default async function BugReportsPage() {
  await requireTeacher();
  const reports = await listBugReports();
  const open = reports.filter((report) => report.status === "new");
  const done = reports.filter((report) => report.status === "done");

  return (
    <main className="flex max-w-[1000px] flex-col gap-8 px-5 pb-14 pt-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">Zgłoszenia</h1>
        <p className="text-small text-ink-2">Błędy zgłoszone przyciskiem z robaczkiem (prawy dolny róg) przez uczniów i z panelu. Ścieżka strony nie zawiera tajnego linku ucznia.</p>
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="section-title text-xl">
          Nowe <span className="font-mono text-sm font-normal text-ink-2">{open.length}</span>
        </h2>
        {open.length ? open.map((report) => <ReportCard key={report.id} report={report} />) : <EmptyState title="Brak nowych zgłoszeń." text="" />}
      </section>
      {done.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="section-title text-xl">
            Załatwione <span className="font-mono text-sm font-normal text-ink-2">{done.length}</span>
          </h2>
          {done.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </section>
      ) : null}
    </main>
  );
}
