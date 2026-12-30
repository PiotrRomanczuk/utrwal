import { countNewBugReports } from "@/db/queries/bug-reports";
import { countSubscribers } from "@/db/queries/subscribers";
import { listStudents } from "@/db/queries/teacher";
import { logout } from "@/features/auth/actions";
import { ReportButton } from "@/features/bug-reports/report-button";
import { SidebarLink } from "@/features/teacher/sidebar-link";
import { requireTeacher } from "@/lib/session";

export default async function PanelLayout({ children }: LayoutProps<"/teacher">) {
  await requireTeacher();
  const [students, newReports, subscriberCount] = await Promise.all([listStudents(), countNewBugReports(), countSubscribers()]);
  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <nav className="flex flex-none flex-wrap items-center gap-1 border-b border-line bg-surface px-3.5 py-2 md:w-[232px] md:flex-col md:flex-nowrap md:items-stretch md:border-b-0 md:border-r md:py-5">
        <div className="px-2.5 font-display text-lg font-extrabold md:pb-[18px]">Lesson Notes</div>
        <div className="label-mono hidden px-2.5 pb-1.5 md:block">Uczniowie</div>
        {students.map((student) => (
          <SidebarLink key={student.id} href={`/teacher/students/${student.id}`} label={student.firstName} meta={student.grade} />
        ))}
        <SidebarLink href="/teacher" label="Wszyscy uczniowie" isExact />
        <SidebarLink href="/teacher/social" label="Social media" />
        <SidebarLink href="/teacher/newsletter" label="Ściąga tygodnia" />
        <SidebarLink href="/teacher/statystyki" label="Statystyki" />
        <SidebarLink href="/teacher/lista-mailowa" label="Lista mailowa" meta={subscriberCount ? String(subscriberCount) : undefined} />
        <SidebarLink href="/teacher/zgloszenia" label="Zgłoszenia" meta={newReports ? String(newReports) : undefined} />
        <form action={logout} className="ml-auto md:ml-0 md:mt-auto">
          <button type="submit" className="flex min-h-10 cursor-pointer items-center px-2.5 text-ink-2">
            Wyloguj
          </button>
        </form>
      </nav>
      <div className="min-w-0 flex-1">{children}</div>
      <ReportButton token={null} size="panel" />
    </div>
  );
}
