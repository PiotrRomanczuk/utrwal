import "server-only";
import { db } from "@/db/client";
import { events } from "@/db/schema";
import type { ServerEventName, StudentEventName } from "./catalog";

type EventInput = {
  actor: "student" | "teacher";
  name: StudentEventName | ServerEventName;
  studentId?: string | null;
  lessonId?: string | null;
  props?: Record<string, unknown>;
};

/** Activity tracking must never break what the user is doing: failures are swallowed. */
export async function recordEvent({ actor, name, studentId = null, lessonId = null, props = {} }: EventInput): Promise<void> {
  try {
    await db.insert(events).values({ actor, name, studentId, lessonId, props });
  } catch {
    // Errors are reported through the logger once it exists; the request goes on.
  }
}
