import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { listIssues } from "@/db/queries/newsletter";
import { countSubscribers } from "@/db/queries/subscribers";
import { CreateDraftButton } from "@/features/newsletter/ui/issue-buttons";
import { sendLabel, STATUS_LABEL, weekLabel } from "@/features/newsletter/ui/labels";
import { weekOf } from "@/features/newsletter/week";
import { requireTeacher } from "@/lib/session";

export default async function NewsletterPage() {
  await requireTeacher();
  const [issues, recipients] = await Promise.all([listIssues(), countSubscribers()]);
  const hasThisWeek = issues.some((issue) => issue.week === weekOf());
  return (
    <main className="flex max-w-[1000px] flex-col gap-7 px-5 pb-14 pt-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.025em]">Ściąga tygodnia</h1>
        <p className="text-small text-ink-2">
          Szkic powstaje sam w czwartek rano. Popraw tekst, wyślij test do siebie i zatwierdź: wydanie wyjdzie w niedzielę o 18:00 do{" "}
          <strong className="text-ink">{recipients}</strong> potwierdzonych adresów.
        </p>
      </div>
      {hasThisWeek ? null : <CreateDraftButton />}
      {issues.length ? (
        <ul className="flex flex-col gap-3">
          {issues.map((issue) => (
            <li key={issue.id}>
              <Link href={`/teacher/newsletter/${issue.id}`} className="flex flex-col gap-1 rounded-lg border-[1.5px] border-line bg-surface p-4 hover:border-ink">
                <span className="label-mono">
                  {weekLabel(issue.week)} · {STATUS_LABEL[issue.status]}
                </span>
                <span className="font-display text-lg font-bold">{issue.subject}</span>
                <span className="text-small text-ink-2">{sendLabel(issue.status, issue.scheduledFor, issue.progress)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nie ma jeszcze żadnego wydania." text="Pierwszy szkic powstanie w czwartek albo od razu z przycisku powyżej." />
      )}
    </main>
  );
}
