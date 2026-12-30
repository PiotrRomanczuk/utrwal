import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { students } from "@/db/schema";
import { bugReportImages, bugReports } from "@/db/schema-bug-reports";

/** Newest first, with the reporter's first name and how many screenshots each report has (bytes stay in the db). */
export async function listBugReports() {
  const reports = await db
    .select({
      id: bugReports.id,
      reporter: bugReports.reporter,
      firstName: students.firstName,
      description: bugReports.description,
      pagePath: bugReports.pagePath,
      viewport: bugReports.viewport,
      userAgent: bugReports.userAgent,
      status: bugReports.status,
      createdAt: bugReports.createdAt,
    })
    .from(bugReports)
    .leftJoin(students, eq(students.id, bugReports.studentId))
    .orderBy(desc(bugReports.createdAt));
  const images = await db.select({ reportId: bugReportImages.reportId, total: count() }).from(bugReportImages).groupBy(bugReportImages.reportId);
  const totals = new Map(images.map((row) => [row.reportId, row.total]));
  return reports.map((report) => ({ ...report, imageCount: totals.get(report.id) ?? 0 }));
}

export type BugReportRow = Awaited<ReturnType<typeof listBugReports>>[number];

export async function countNewBugReports(): Promise<number> {
  const [row] = await db.select({ total: count() }).from(bugReports).where(eq(bugReports.status, "new"));
  return row?.total ?? 0;
}
