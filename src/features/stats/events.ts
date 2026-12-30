import { z } from "zod";

/** What the public pages count. The browser may report only CLIENT_EVENTS; the rest are counted on the server. */
export const STAT_EVENTS = ["campaign_visit", "test_start", "test_finish", "subscribe", "share"] as const;
export type StatEvent = (typeof STAT_EVENTS)[number];

export const CLIENT_EVENTS = ["campaign_visit", "test_start", "share"] as const satisfies readonly StatEvent[];

export const EVENT_LABEL: Record<StatEvent, string> = {
  campaign_visit: "Wejścia z kampanii",
  test_start: "Start testu",
  test_finish: "Koniec testu",
  subscribe: "Zapis na ściągę",
  share: "Udostępnienia",
};

const clientEvent = z.object({
  event: z.enum(CLIENT_EVENTS),
  /** Short plain tag, e.g. "test" for a shared link; "" when none. */
  detail: z.string().regex(/^[a-z0-9_-]{0,32}$/),
});

export type ClientStat = z.infer<typeof clientEvent>;

/** Accepts only a known browser event with a plain short detail; anything else is dropped. */
export function parseClientStat(event: unknown, detail: unknown = ""): ClientStat | null {
  const parsed = clientEvent.safeParse({ event, detail });
  return parsed.success ? parsed.data : null;
}

/** Calendar day in Poland, so a visit at 00:30 counts for the day the teacher sees. */
export function statDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(now);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** First day of a range of `days` days ending today, e.g. 7 → today and the six days before. */
export function rangeStart(days: number, now: Date = new Date()): string {
  return statDay(new Date(now.getTime() - (days - 1) * DAY_MS));
}
