import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getStudent } from "@/db/queries/teacher";
import { focusUnit } from "@/features/matura/book";
import { heatmap, topErrors } from "@/features/matura/diagnosis";
import { loadBook } from "@/features/matura/load";
import { HeatmapTable } from "@/features/matura/ui/heatmap-table";
import { StatusPill } from "@/features/matura/ui/status-pill";
import { ErrorList, UnitStatusList } from "@/features/matura/ui/teacher-units";
import { formatFullDate } from "@/lib/dates";
import { requireTeacher } from "@/lib/session";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function TeacherMaturaPage({ params, searchParams }: PageProps<"/teacher/students/[id]/matura">) {
  await requireTeacher();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const student = UUID.test(id) ? await getStudent(id) : null;
  if (!student) notFound();
  const { book, attempts, score } = await loadBook(student.id);
  const standard = query.wynik === "bez";
  const cells = heatmap(attempts);
  const rows = book.filter((unit) => unit.itemCount > 0 || unit.attempts > 0);
  const focus = focusUnit(book);
  const base = `/teacher/students/${student.id}/matura`;

  return (
    <main className="flex max-w-[1180px] flex-col gap-8 px-5 pb-14 pt-7">
      <Link href={`/teacher/students/${student.id}`} className="inline-flex items-center gap-1.5 text-[0.9375rem] text-ink-2">
        <ArrowLeft size={16} aria-hidden />
        {student.firstName}
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-[-0.025em]">{student.firstName} · diagnoza</h1>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[0.8125rem]">
            {student.examDate ? <span className="rounded-full border border-line-strong px-2.5 py-0.5">matura {formatFullDate(student.examDate)}</span> : null}
            {student.hasDyslexia ? <span className="rounded-full border border-line-strong px-2.5 py-0.5">dysleksja: dostosowanie</span> : null}
          </div>
        </div>
        {student.hasDyslexia ? (
          <nav aria-label="Sposób liczenia wyniku" className="flex rounded-md border border-line-strong text-[0.875rem]">
            <Link href={base} aria-current={!standard} className={`min-h-10 rounded-l-md px-3 py-2 ${standard ? "" : "bg-accent text-accent-ink"}`}>
              Z dostosowaniem
            </Link>
            <Link href={`${base}?wynik=bez`} aria-current={standard} className={`min-h-10 rounded-r-md px-3 py-2 ${standard ? "bg-accent text-accent-ink" : ""}`}>
              Bez dostosowania
            </Link>
          </nav>
        ) : null}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {focus ? (
          <section className="rounded-lg border-2 border-ink bg-surface p-5">
            <div className="label-mono">Proponowany dział na następną lekcję</div>
            <div className="mt-2 flex items-center gap-3">
              <span className="font-display text-2xl font-extrabold">{focus.id}</span>
              <span className="font-display text-lg font-bold">{focus.title}</span>
            </div>
            <div className="mt-3">
              <StatusPill status={focus.status} passPct={focus.passPct} />
            </div>
          </section>
        ) : null}
        <section className="rounded-lg border border-line bg-surface p-5">
          <div className="label-mono">Środki językowe</div>
          {score ? (
            <p className="mt-2 text-lg">
              {student.firstName} <strong>{score.own}%</strong>
              {score.national !== null ? ` · Polska ${score.national}% (te same zadania)` : ""} · {score.attempts} odpowiedzi
            </p>
          ) : (
            <p className="mt-2 text-ink-2">Brak odpowiedzi w książce maturalnej.</p>
          )}
        </section>
      </div>
      <section>
        <h2 className="section-title mb-4 text-xl">Działy × formaty CKE</h2>
        <HeatmapTable rows={rows} cells={cells} standard={standard} />
      </section>
      <div className="grid gap-8 lg:grid-cols-2">
        <ErrorList errors={topErrors(attempts)} />
        <UnitStatusList studentId={student.id} book={book} />
      </div>
    </main>
  );
}
