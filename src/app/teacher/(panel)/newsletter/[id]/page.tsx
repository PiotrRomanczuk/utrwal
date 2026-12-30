import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getIssue } from "@/db/queries/newsletter";
import { countSubscribers } from "@/db/queries/subscribers";
import { blockFor, levelFor } from "@/features/newsletter/content";
import { issueEmail } from "@/features/newsletter/email/issue-email";
import { IssueButtons } from "@/features/newsletter/ui/issue-buttons";
import { IssueEditor } from "@/features/newsletter/ui/issue-editor";
import { sendLabel, STATUS_LABEL, weekLabel } from "@/features/newsletter/ui/labels";
import { PLACEMENT_LEVELS } from "@/features/placement/levels";
import { siteUrl } from "@/lib/email/send";
import { requireTeacher } from "@/lib/session";

const PREVIEW_TOKEN = "00000000-0000-4000-8000-000000000000";

export default async function IssuePage({ params, searchParams }: PageProps<"/teacher/newsletter/[id]">) {
  await requireTeacher();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [issue, recipients] = await Promise.all([getIssue(id), countSubscribers()]);
  if (!issue) notFound();
  const { poziom } = await searchParams;
  const level = levelFor(typeof poziom === "string" ? poziom : null);
  const shown = blockFor(issue.content, level)?.level ?? level;
  const mail = issueEmail(issue, shown, siteUrl(), PREVIEW_TOKEN);
  const { mistake } = issue.content;

  return (
    <main className="flex max-w-[1100px] flex-col gap-6 px-5 pb-14 pt-7">
      <div className="flex flex-col gap-1">
        <Link href="/teacher/newsletter" className="text-small text-ink-2 underline">
          ← Wszystkie wydania
        </Link>
        <span className="label-mono">
          {weekLabel(issue.week)} · {STATUS_LABEL[issue.status]}
        </span>
        <h1 className="font-display text-3xl font-extrabold leading-[1.1] tracking-[-0.02em]">{issue.subject}</h1>
        <p className="text-small text-ink-2">{sendLabel(issue.status, issue.scheduledFor, issue.progress)}</p>
      </div>
      <IssueButtons issueId={issue.id} status={issue.status} failed={issue.progress.failed} recipients={recipients} />
      <div className="grid gap-6 lg:grid-cols-2">
        {issue.status === "draft" ? (
          <IssueEditor issueId={issue.id} subject={issue.subject} preheader={issue.preheader} wrong={mistake.wrong} right={mistake.right} paragraphs={mistake.paragraphs} />
        ) : (
          <p className="text-small text-ink-2">Tekst można zmieniać tylko w szkicu.</p>
        )}
        <section className="flex flex-col gap-2" aria-label="Podgląd maila">
          <nav className="flex flex-wrap gap-1.5" aria-label="Poziom w podglądzie">
            {PLACEMENT_LEVELS.map((option) => (
              <Link
                key={option}
                href={`?poziom=${option}`}
                aria-current={option === shown ? "page" : undefined}
                className={`rounded-md border px-2.5 py-1 font-mono text-sm ${option === shown ? "border-ink bg-ink text-surface" : "border-line bg-surface"}`}
              >
                {option}
                {issue.content.levels[option] ? "" : " –"}
              </Link>
            ))}
          </nav>
          <iframe title="Podgląd maila" srcDoc={mail.html} sandbox="" className="h-[880px] w-full rounded-lg border border-line bg-surface" />
        </section>
      </div>
    </main>
  );
}
