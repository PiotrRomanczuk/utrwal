import "server-only";
import { cookies } from "next/headers";
import { db } from "@/db/client";
import { getStudentByToken } from "@/db/queries/student";
import { bugReportImages, bugReports } from "@/db/schema-bug-reports";
import { isDemoToken } from "@/lib/demo";
import { createThrottle } from "@/lib/login-throttle";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import type { ImageMime, ReportFields } from "./report-input";

export type Reporter = { kind: "student"; studentId: string } | { kind: "teacher" };

/** Reports per person per hour; in memory, like the login throttle (one process on uwh). */
const throttle = createThrottle(10, 60 * 60 * 1000);

/**
 * Only people in the test: a student with a live link or the logged-in teacher. The public
 * demo account and anonymous visitors cannot file reports, so nobody can flood the table.
 */
export async function resolveReporter(token: string): Promise<Reporter | null> {
  if (token) {
    if (isDemoToken(token)) return null;
    const student = await getStudentByToken(token);
    return student ? { kind: "student", studentId: student.id } : null;
  }
  const isTeacher = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  return isTeacher ? { kind: "teacher" } : null;
}

const throttleKey = (reporter: Reporter) => (reporter.kind === "student" ? `student:${reporter.studentId}` : "teacher");

export function isThrottled(reporter: Reporter): boolean {
  return throttle.isBlocked(throttleKey(reporter));
}

export async function saveReport(reporter: Reporter, fields: ReportFields, images: Array<{ mime: ImageMime; bytes: Buffer }>): Promise<string> {
  throttle.recordFailure(throttleKey(reporter)); // every report counts towards the hourly limit
  return db.transaction(async (tx) => {
    const [report] = await tx
      .insert(bugReports)
      .values({ ...fields, reporter: reporter.kind, studentId: reporter.kind === "student" ? reporter.studentId : null })
      .returning({ id: bugReports.id });
    if (images.length) {
      await tx.insert(bugReportImages).values(images.map((image, i) => ({ reportId: report.id, position: i + 1, ...image })));
    }
    return report.id;
  });
}
