import { z } from "zod";
import { PLACEMENT_LEVELS } from "@/features/placement/levels";

/** Forms that collect addresses: under the test result and on the home page. */
export const SUBSCRIBE_SOURCES = ["placement", "home"] as const;
export type SubscribeSource = (typeof SUBSCRIBE_SOURCES)[number];

export type Subscription = { email: string; level: (typeof PLACEMENT_LEVELS)[number] | null; source: SubscribeSource };

export type SubscribeError = "email" | "consent" | "bot";

const form = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  consent: z.literal("on"),
  level: z.enum(PLACEMENT_LEVELS).nullable(),
  source: z.enum(SUBSCRIBE_SOURCES),
  /** Hidden field people never see; bots fill every input. */
  website: z.literal(""),
});

/** Reads the sign-up form; the first problem found decides the message. */
export function parseSubscription(formData: FormData): { ok: true; value: Subscription } | { ok: false; error: SubscribeError } {
  const level = formData.get("level");
  const parsed = form.safeParse({
    email: formData.get("email") ?? "",
    consent: formData.get("consent") ?? "",
    level: typeof level === "string" && level !== "" ? level : null,
    website: formData.get("website") ?? "",
    source: formData.get("source") ?? "",
  });
  if (parsed.success) return { ok: true, value: { email: parsed.data.email, level: parsed.data.level, source: parsed.data.source } };
  const fields = new Set(parsed.error.issues.map((issue) => issue.path[0]));
  if (fields.has("website")) return { ok: false, error: "bot" };
  if (fields.has("email")) return { ok: false, error: "email" };
  return { ok: false, error: fields.has("consent") ? "consent" : "email" };
}
