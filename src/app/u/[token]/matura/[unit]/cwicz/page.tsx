import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAttemptRows, getMaturaUnit, getUnitItems } from "@/db/queries/matura";
import { getStudentByToken } from "@/db/queries/student";
import { hasMaturaBook } from "@/features/levels/levels";
import { passes } from "@/features/matura/book";
import { FORMAT_LABELS } from "@/features/matura/diagnosis";
import { PracticeSession } from "@/features/matura/ui/practice-session";

export const metadata: Metadata = { title: "Ćwicz" };

const SESSION_SIZE = 8;

export default async function MaturaPracticePage({ params, searchParams }: PageProps<"/u/[token]/matura/[unit]/cwicz">) {
  const [{ token, unit: unitId }, query] = await Promise.all([params, searchParams]);
  const student = await getStudentByToken(token);
  if (!student || !hasMaturaBook(student)) notFound();
  const format = typeof query.format === "string" && query.format in FORMAT_LABELS ? query.format : null;
  const [unit, allItems, attempts] = await Promise.all([getMaturaUnit(unitId), getUnitItems(unitId), getAttemptRows(student.id)]);
  if (!unit) notFound();

  const items = format ? allItems.filter((item) => item.format === format) : allItems;
  if (!items.length) notFound();
  const own = attempts.filter((attempt) => attempt.unitId === unitId);
  // Items never answered right come first; the rest keep the book order.
  const passedIds = new Set(own.filter((attempt) => passes(attempt.verdict)).map((attempt) => attempt.itemId));
  const ordered = [...items.filter((item) => !passedIds.has(item.id)), ...items.filter((item) => passedIds.has(item.id))].slice(0, SESSION_SIZE);
  const title = `Ćwicz · ${unit.id} · ${format ? FORMAT_LABELS[format].toLowerCase() : "wszystkie formaty"}`;

  return (
    <PracticeSession
      token={token}
      items={ordered}
      hasDyslexia={student.hasDyslexia}
      title={title}
      exitHref={`/u/${token}/matura/${unitId}`}
      unit={{ id: unit.id, passed: own.filter((attempt) => passes(attempt.verdict)).length, attempts: own.length }}
    />
  );
}
