import Link from "next/link";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { formatActivity } from "@/lib/dates";
import type { StudentOverview } from "./attention";

type Props = { student: StudentOverview & { reasons: string[] } };

/** One line of the students list: last practice, the past week and this lesson's homework. */
export function StudentRow({ student }: Props) {
  const accuracy = student.answers7d ? Math.round((student.correct7d / student.answers7d) * 100) : null;
  const week = student.answers7d ? `7 dni: ${student.answers7d} odp. · ${accuracy}% · ${student.minutes7d} min` : "7 dni: brak ćwiczeń";
  return (
    <Link
      href={`/teacher/students/${student.id}`}
      className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-line py-2.5"
    >
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-semibold">{student.firstName}</span>
        <span className="font-mono text-[0.8125rem] text-ink-2">{[student.grade, student.levels].filter(Boolean).join(" · ")}</span>
        {student.reasons.map((reason) => (
          <span key={reason} className="inline-flex items-center gap-1 rounded-full bg-rev-soft px-2 py-0.5 text-[0.75rem] font-semibold text-rev">
            <AlertTriangle size={12} aria-hidden />
            {reason}
          </span>
        ))}
      </span>
      <ChevronRight size={18} className="row-span-2 text-ink-2" aria-hidden />
      <span className="flex flex-wrap gap-x-4 text-[0.8125rem] text-ink-2">
        {student.lastActivity ? <span>ćwiczył(a): {formatActivity(student.lastActivity)}</span> : null}
        <span>{week}</span>
        {student.homeworkTotal ? <span>praca domowa: {student.homeworkDone}/{student.homeworkTotal}</span> : null}
      </span>
    </Link>
  );
}
