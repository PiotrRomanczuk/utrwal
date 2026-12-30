import "server-only";
import { headers } from "next/headers";
import { bumpStat } from "@/db/queries/stats";
import { campaignFromReferer } from "@/features/subscribers/campaign";
import { statDay, type StatEvent } from "./events";

/**
 * Counts one event for the campaign of the page it came from (Server Actions post to the page, so the
 * Referer carries its utm_* tags). Stats must never break the page, so a failure is only logged.
 */
export async function countEvent(event: StatEvent, detail = "") {
  try {
    const { utmSource } = campaignFromReferer((await headers()).get("referer"));
    await bumpStat({ day: statDay(), event, detail, utmSource: utmSource ?? "" });
  } catch (error) {
    console.error("[stats] count failed:", error instanceof Error ? error.message : error);
  }
}
