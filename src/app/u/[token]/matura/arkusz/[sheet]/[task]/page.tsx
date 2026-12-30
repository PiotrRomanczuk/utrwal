import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSheetItems } from "@/db/queries/matura";
import { getStudentByToken } from "@/db/queries/student";
import { hasMaturaBook } from "@/features/levels/levels";
import { sheetLabel } from "@/features/matura/labels";
import { SheetSession } from "@/features/matura/ui/sheet-session";

export const metadata: Metadata = { title: "Arkusz na czas" };

// Rough share of the 150-minute paper: zadania 7–9 together take about 20 minutes.
const GOAL_MINUTES: Record<string, number> = { "7": 8, "8": 5, "9": 7 };

export default async function MaturaSheetPage({ params }: PageProps<"/u/[token]/matura/arkusz/[sheet]/[task]">) {
  const { token, sheet, task } = await params;
  const student = await getStudentByToken(token);
  if (!student || !hasMaturaBook(student) || !/^\d{4}-\d{2}$/.test(sheet)) notFound();
  const items = await getSheetItems(sheet, task);
  if (!items.length) notFound();

  return (
    <SheetSession
      token={token}
      items={items}
      hasDyslexia={student.hasDyslexia}
      title={`Arkusz · ${sheetLabel(sheet)} · zad. ${task}`}
      goalSeconds={(GOAL_MINUTES[task] ?? 7) * 60}
      exitHref={`/u/${token}/matura`}
    />
  );
}
