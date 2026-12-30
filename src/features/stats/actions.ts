"use server";

import { headers } from "next/headers";
import { clientKey, createThrottle } from "@/lib/login-throttle";
import { countEvent } from "./count";
import { parseClientStat } from "./events";

// A real visitor sends a handful of events; this only stops a script from inflating the numbers.
const throttle = createThrottle(60);

/** Browser-side events (campaign visit, test start, share). Fire-and-forget: it never reports errors. */
export async function trackEvent(event: string, detail = ""): Promise<void> {
  const stat = parseClientStat(event, detail);
  if (!stat) return;
  const key = clientKey(await headers());
  if (throttle.isBlocked(key)) return;
  throttle.recordFailure(key);
  await countEvent(stat.event, stat.detail);
}
