"use server";

import { readFileSync } from "node:fs";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import * as jobs from "@/db/queries/newsletter-jobs";
import { newsletterIssues, newsletterSends } from "@/db/schema-newsletter";
import { site } from "@/features/landing/site";
import { sendEmail, siteUrl } from "@/lib/email/send";
import { requireTeacher } from "@/lib/session";
import { contentFile } from "@/lib/content-file";
import { buildDraft } from "./build-draft";
import { issueContentSchema, mistakeSchema } from "./content";
import { fallbackText } from "./draft-prompt";
import { parseIssueEdit } from "./edit";
import { issueEmail } from "./email/issue-email";
import { sendTimeFor, weekOf } from "./week";

export type IssueActionState = { message: string | null; isError: boolean };
type Status = (typeof newsletterIssues.$inferSelect)["status"];

const id = z.uuid();
/** Token in the test mail's links: valid shape, belongs to nobody. */
const TEST_TOKEN = "00000000-0000-4000-8000-000000000000";

const ok = (message: string | null = null): IssueActionState => {
  revalidatePath("/teacher/newsletter", "layout");
  return { message, isError: false };
};
const fail = (message: string): IssueActionState => ({ message, isError: true });

async function issueIn(issueId: string, statuses: Status[]) {
  if (!id.safeParse(issueId).success) return null;
  const [issue] = await db.select().from(newsletterIssues).where(and(eq(newsletterIssues.id, issueId), inArray(newsletterIssues.status, statuses)));
  return issue ?? null;
}

/** "Utwórz szkic" when the Thursday job has not run yet; without the model, the teacher writes the text. */
export async function createDraftNow(): Promise<IssueActionState> {
  await requireTeacher();
  const week = weekOf();
  if (await jobs.issueExists(week)) return fail("Ten tydzień ma już wydanie.");
  const pool = z.object({ items: z.array(mistakeSchema) }).parse(JSON.parse(readFileSync(contentFile("newsletter/mistakes.json"), "utf8"))).items;
  const draft = await buildDraft({ pool, used: await jobs.usedContent(), candidates: (level) => jobs.vocabCandidates(level), write: async (m) => fallbackText(m), names: [], fallback: fallbackText, seed: Date.now() % 100_000 });
  await jobs.insertDraft({ week, ...draft, scheduledFor: sendTimeFor(week) });
  return ok("Szkic gotowy.");
}

export async function saveIssue(issueId: string, _state: IssueActionState, formData: FormData): Promise<IssueActionState> {
  await requireTeacher();
  const issue = await issueIn(issueId, ["draft"]);
  if (!issue) return fail("Edytować można tylko szkic.");
  const edit = parseIssueEdit(formData);
  if (!edit) return fail("Uzupełnij temat, zajawkę, oba zdania i co najmniej jeden akapit.");
  const content = issueContentSchema.parse({ ...issue.content, mistake: { ...issue.content.mistake, wrong: edit.wrong, right: edit.right, paragraphs: edit.paragraphs } });
  await db.update(newsletterIssues).set({ subject: edit.subject, preheader: edit.preheader, content, updatedAt: new Date() }).where(eq(newsletterIssues.id, issueId));
  return ok("Zapisane.");
}

/** The B1 version to the teacher's own address (through the outbox outside production). */
export async function sendTest(issueId: string): Promise<IssueActionState> {
  await requireTeacher();
  const issue = await issueIn(issueId, ["draft", "approved", "sending", "sent"]);
  if (!issue) return fail("Nie ma takiego wydania.");
  try {
    await sendEmail({ to: site.email, ...issueEmail(issue, "B1", siteUrl(), TEST_TOKEN), subject: `[TEST] ${issue.subject}` });
  } catch (error) {
    return fail(`Nie wysłano: ${error instanceof Error ? error.message : "błąd"}`);
  }
  return ok(`Test wysłany na ${site.email}.`);
}

/** draft → approved (goes out at its time); approved → draft; "Wyślij teraz" moves the time to now. */
export async function setIssueStatus(issueId: string, action: "approve" | "unapprove" | "sendNow"): Promise<IssueActionState> {
  await requireTeacher();
  const issue = await issueIn(issueId, action === "approve" ? ["draft"] : ["approved"]);
  if (!issue) return fail("Nie można zmienić statusu.");
  const now = new Date();
  const changes =
    action === "approve" ? { status: "approved" as const, approvedAt: now } : action === "unapprove" ? { status: "draft" as const, approvedAt: null } : { scheduledFor: now };
  await db.update(newsletterIssues).set({ ...changes, updatedAt: now }).where(eq(newsletterIssues.id, issueId));
  return ok(action === "sendNow" ? "Wysyłka ruszy w ciągu 5 minut." : null);
}

/** Failed addresses get another three attempts in the next runs of the send job. */
export async function retryFailed(issueId: string): Promise<IssueActionState> {
  await requireTeacher();
  const issue = await issueIn(issueId, ["sending", "sent"]);
  if (!issue) return fail("Nie ma takiego wydania.");
  await db.update(newsletterSends).set({ status: "pending", attempts: 0, error: null }).where(and(eq(newsletterSends.issueId, issueId), eq(newsletterSends.status, "failed")));
  await db.update(newsletterIssues).set({ status: "sending", updatedAt: new Date() }).where(eq(newsletterIssues.id, issueId));
  return ok("Nieudane wrócą do kolejki.");
}
