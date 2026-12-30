import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { Note } from "@/components/ui/markdown";
import { getMaturaUnit, getUnitItems } from "@/db/queries/matura";
import { getStudentByToken } from "@/db/queries/student";
import { hasMaturaBook } from "@/features/levels/levels";
import { passes } from "@/features/matura/book";
import { loadBook } from "@/features/matura/load";
import { pct } from "@/features/matura/status";
import { StatusPill } from "@/features/matura/ui/status-pill";
import { ExamExample, FormatList, SessionHistory, type DaySession, type FormatStat } from "@/features/matura/ui/unit-view";
import { BackHeader } from "@/features/student/headers";

export default async function MaturaUnitPage({ params }: PageProps<"/u/[token]/matura/[unit]">) {
  const { token, unit: unitId } = await params;
  const student = await getStudentByToken(token);
  if (!student || !hasMaturaBook(student)) notFound();
  const [{ book, attempts }, items] = await Promise.all([loadBook(student.id), getUnitItems(unitId)]);
  const unit = book.find((entry) => entry.id === unitId);
  if (!unit) notFound();

  const own = attempts.filter((attempt) => attempt.unitId === unitId);
  const formats = [...new Set(items.map((item) => item.format))];
  const stats: FormatStat[] = formats.map((format) => {
    const done = own.filter((attempt) => attempt.format === format);
    return {
      format,
      itemCount: items.filter((item) => item.format === format).length,
      attempts: done.length,
      passPct: done.length ? pct(done.filter((attempt) => passes(attempt.verdict)).length / done.length) : null,
    };
  });
  const byDay = new Map<string, DaySession>();
  for (const attempt of own) {
    const day = attempt.createdAt.toISOString().slice(0, 10);
    const session = byDay.get(day) ?? { day, total: 0, passed: 0 };
    session.total += 1;
    session.passed += passes(attempt.verdict) ? 1 : 0;
    byDay.set(day, session);
  }
  const example = [...items].filter((item) => item.nationalPct !== null).sort((a, b) => (a.nationalPct ?? 0) - (b.nationalPct ?? 0))[0];
  const base = `/u/${token}/matura/${unitId}`;

  return (
    <>
      <BackHeader href={`/u/${token}/matura`} label="Książka" />
      <main className="stagger-enter mx-auto flex w-full max-w-[760px] flex-col gap-8 px-5 pb-14 pt-7">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="label-mono">Dział {unit.id}</span>
            <StatusPill status={unit.status} passPct={unit.passPct} />
          </div>
          <h1 className="font-display text-h1 font-extrabold tracking-[-0.02em]">{unit.title}</h1>
          <p className="text-ink-2">{unit.summary}</p>
          {items.length ? (
            <Link href={`${base}/cwicz`} className={buttonClass("primary", "student", "self-start")}>
              Ćwicz wszystkie formaty ({items.length})
            </Link>
          ) : (
            <p className="rounded-md bg-sunken px-4 py-3 text-[0.9375rem] text-ink-2">Ten dział przerabiamy na lekcji; ćwiczenia pojawią się tutaj.</p>
          )}
        </div>
        <UnitCheatsheet unitId={unitId} />
        {example ? <ExamExample item={example} /> : null}
        {stats.length ? <FormatList stats={stats} base={base} /> : null}
        <SessionHistory sessions={[...byDay.values()].reverse()} />
      </main>
    </>
  );
}

async function UnitCheatsheet({ unitId }: { unitId: string }) {
  const unit = await getMaturaUnit(unitId);
  if (!unit?.cheatsheetMd) return null;
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h2 className="label-mono mb-3">Ściąga</h2>
      <div className="font-reading text-[1.0625rem]">
        <Note markdown={unit.cheatsheetMd} />
      </div>
    </section>
  );
}
