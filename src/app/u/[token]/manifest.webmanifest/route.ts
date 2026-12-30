import { getStudentByToken } from "@/db/queries/student";
import { studentManifest } from "@/features/student/manifest";

/** Per-student manifest: the installed app opens straight on the student's own secret link. */
export async function GET(_request: Request, { params }: RouteContext<"/u/[token]/manifest.webmanifest">) {
  const { token } = await params;
  const student = await getStudentByToken(token);
  if (!student) return new Response("Not found", { status: 404 });
  return new Response(JSON.stringify(studentManifest(token, student.firstName)), {
    headers: {
      "Content-Type": "application/manifest+json",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
