"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { bugReports } from "@/db/schema-bug-reports";
import { requireTeacher } from "@/lib/session";

/** Teacher marks a report handled, or reopens it. */
export async function setBugReportStatus(reportId: string, status: "new" | "done"): Promise<void> {
  await requireTeacher();
  if (!z.uuid().safeParse(reportId).success || !["new", "done"].includes(status)) return;
  await db.update(bugReports).set({ status }).where(eq(bugReports.id, reportId));
  revalidatePath("/teacher", "layout");
}

export async function deleteBugReport(reportId: string): Promise<void> {
  await requireTeacher();
  if (!z.uuid().safeParse(reportId).success) return;
  await db.delete(bugReports).where(eq(bugReports.id, reportId));
  revalidatePath("/teacher", "layout");
}
