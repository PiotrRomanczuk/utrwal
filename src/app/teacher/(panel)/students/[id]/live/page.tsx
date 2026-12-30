import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getStudent } from "@/db/queries/teacher";
import { LiveView } from "@/features/live/live-view";
import { requireTeacher } from "@/lib/session";

const UUID = /^[0-9a-f-]{36}$/i;

export const metadata = { title: "Podgląd na żywo" };

export default async function LiveStudentPage({ params }: PageProps<"/teacher/students/[id]/live">) {
  await requireTeacher();
  const { id } = await params;
  const student = UUID.test(id) ? await getStudent(id) : null;
  if (!student) notFound();

  return (
    <main className="flex max-w-[1000px] flex-col gap-5 px-5 pb-14 pt-7">
      <Link href={`/teacher/students/${student.id}`} className="inline-flex items-center gap-1.5 text-[0.9375rem] text-ink-2">
        <ArrowLeft size={16} aria-hidden />
        {student.firstName}
      </Link>
      <h1 className="font-display text-3xl font-extrabold leading-[1.05] tracking-[-0.025em]">Ekran: {student.firstName}</h1>
      <LiveView studentId={student.id} firstName={student.firstName} />
    </main>
  );
}
