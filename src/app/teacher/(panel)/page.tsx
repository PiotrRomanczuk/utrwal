import { EmptyState } from "@/components/ui/empty-state";
import { getStudentsOverview } from "@/db/queries/overview";
import { sortByAttention } from "@/features/teacher/attention";
import { NewStudentForm } from "@/features/teacher/new-student-form";
import { StudentRow } from "@/features/teacher/student-row";
import { requireTeacher } from "@/lib/session";

export default async function StudentsPage() {
  await requireTeacher();
  const students = sortByAttention(await getStudentsOverview());
  const flagged = students.filter((student) => student.reasons.length > 0).length;
  return (
    <main className="flex max-w-[1000px] flex-col gap-7 px-5 pb-14 pt-7">
      <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">Uczniowie</h1>
      <section>
        {students.length ? (
          <>
            <h2 className="section-title flex flex-wrap items-baseline justify-between gap-3 text-xl">
              Lista
              <span className="font-mono text-[0.8125rem] font-normal text-ink-2">
                {flagged ? `wymaga uwagi: ${flagged}` : "wszyscy na bieżąco"}
              </span>
            </h2>
            {students.map((student) => (
              <StudentRow key={student.id} student={student} />
            ))}
          </>
        ) : (
          <EmptyState title="Nie ma jeszcze uczniów" text="Dodaj pierwszego ucznia poniżej. Dostanie własny tajny link." />
        )}
      </section>
      <NewStudentForm />
    </main>
  );
}
