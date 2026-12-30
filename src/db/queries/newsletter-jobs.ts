import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { students } from "@/db/schema";
import { newsletterIssues } from "@/db/schema-newsletter";
import { vocabEntries } from "@/db/schema-vocab";
import type { IssueContent } from "@/features/newsletter/content";
import type { WordCandidate } from "@/features/newsletter/pick";
import type { PlacementLevel } from "@/features/placement/levels";

// No "server-only": the draft and send jobs (scripts/newsletter-*.ts) run outside Next.

export async function issueExists(week: string): Promise<boolean> {
  const [row] = await db.select({ id: newsletterIssues.id }).from(newsletterIssues).where(eq(newsletterIssues.week, week));
  return Boolean(row);
}

/** Mistake keys and words of earlier issues, so a new issue repeats neither. */
export async function usedContent(): Promise<{ mistakeKeys: Set<string>; words: Set<string> }> {
  const rows = await db.select({ content: newsletterIssues.content }).from(newsletterIssues).orderBy(desc(newsletterIssues.week));
  const mistakeKeys = new Set(rows.map((row) => row.content.mistake.key));
  const words = new Set(rows.flatMap((row) => Object.values(row.content.levels).flatMap((block) => block?.words.map((word) => word.en.toLowerCase()) ?? [])));
  return { mistakeKeys, words };
}

/** Dictionary words of one level that have an example sentence, best first, with some randomness. */
export async function vocabCandidates(level: PlacementLevel, limit = 60): Promise<WordCandidate[]> {
  const rows = await db
    .select({ en: vocabEntries.headword, pl: vocabEntries.pl, examples: vocabEntries.examples, isVerified: vocabEntries.isVerified, examCount: vocabEntries.examCount })
    .from(vocabEntries)
    .where(and(eq(vocabEntries.level, level), gt(sql`jsonb_array_length(${vocabEntries.examples})`, 0)))
    .orderBy(desc(vocabEntries.isVerified), sql`random()`)
    .limit(limit);
  return rows.map(({ examples, ...row }) => ({ ...row, example: examples[0].en }));
}

export async function studentNames(): Promise<string[]> {
  return (await db.select({ firstName: students.firstName }).from(students)).map((row) => row.firstName);
}

type NewIssue = { week: string; subject: string; preheader: string; content: IssueContent; scheduledFor: Date };

/** Inserts the week's draft; returns false when another run created it first. */
export async function insertDraft(issue: NewIssue): Promise<boolean> {
  const inserted = await db.insert(newsletterIssues).values(issue).onConflictDoNothing({ target: newsletterIssues.week }).returning({ id: newsletterIssues.id });
  return inserted.length > 0;
}
