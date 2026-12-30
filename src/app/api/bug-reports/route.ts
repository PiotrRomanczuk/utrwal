import { MAX_BODY_BYTES, parseReportForm, REPORTER_TOKEN_HEADER } from "@/features/bug-reports/report-input";
import { isThrottled, resolveReporter, saveReport } from "@/features/bug-reports/save-report";
import { readBodyWithLimit } from "@/lib/body-limit";

const reply = (status: number, error: string | null) => Response.json({ error }, { status });

/**
 * POST /api/bug-reports — multipart form from the "Zgłoś błąd" button. A route handler rather than
 * a Server Action because screenshots exceed the 1 MB Server Action body limit. Size and reporter
 * are checked from the headers first; the body is then read only up to the size limit.
 */
export async function POST(request: Request) {
  // Deliberate second check besides readBodyWithLimit: refuse before the reporter lookup hits the database.
  const declared = Number(request.headers.get("content-length"));
  if (declared > MAX_BODY_BYTES) return reply(413, "Zgłoszenie jest za duże.");

  const reporter = await resolveReporter(request.headers.get(REPORTER_TOKEN_HEADER) ?? "");
  if (!reporter) return reply(401, "Zgłoszenia przyjmujemy tylko od uczestników testów.");
  if (isThrottled(reporter)) return reply(429, "Dużo zgłoszeń w ostatniej godzinie. Spróbuj później.");

  const body = await readBodyWithLimit(request, MAX_BODY_BYTES, "Zgłoszenie jest za duże.");
  if (body instanceof Response) return body;

  let form: FormData;
  try {
    form = await new Response(new Blob([body]), { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
  } catch {
    return reply(400, "Nieprawidłowe dane zgłoszenia.");
  }

  const parsed = await parseReportForm(form);
  if (!parsed.ok) return reply(400, parsed.error);

  await saveReport(reporter, parsed.fields, parsed.images);
  return reply(201, null);
}
