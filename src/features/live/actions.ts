"use server";

import { asc, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { maturaItems } from "@/db/schema-matura";
import { requireTeacher } from "@/lib/session";

export type AnswerKeyRow = { id: string; number: string | null; accepted: string[]; rule: string };

const itemIds = z.array(z.uuid()).max(30);

/** CKE key for the matura items on the student's screen; teacher only, never sent to the student's page. */
export async function getLiveAnswerKey(ids: string[]): Promise<AnswerKeyRow[]> {
  await requireTeacher();
  const parsed = itemIds.safeParse(ids);
  if (!parsed.success || !parsed.data.length) return [];
  return db
    .select({ id: maturaItems.id, number: maturaItems.number, accepted: maturaItems.accepted, rule: maturaItems.rule })
    .from(maturaItems)
    .where(inArray(maturaItems.id, parsed.data))
    .orderBy(asc(maturaItems.position));
}
