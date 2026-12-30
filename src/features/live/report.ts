import { MAX_TYPED, type AudioEvent } from "./protocol";

/**
 * Lets any code on a student page add an event to the live stream without knowing
 * about it: StudentMirror listens for this window event and sends it on the next flush.
 * With no mirror mounted (teacher pages, demo, tests) the event simply goes nowhere.
 */
export const LIVE_EVENT = "ln-live";

export type ReportedEvent = AudioEvent;

export function reportLive(event: ReportedEvent): void {
  if (typeof window === "undefined") return;
  const detail: ReportedEvent = { ...event, text: event.text.slice(0, MAX_TYPED) };
  if (!detail.text) return;
  window.dispatchEvent(new CustomEvent<ReportedEvent>(LIVE_EVENT, { detail }));
}

/** Narrow an incoming window event back to something safe to queue. */
export function reportedFrom(event: Event): ReportedEvent | null {
  if (!(event instanceof CustomEvent)) return null;
  const detail: unknown = event.detail;
  if (typeof detail !== "object" || detail === null) return null;
  const { type, text, isSlow } = detail as Record<string, unknown>;
  if (type !== "audio" || typeof text !== "string" || !text || typeof isSlow !== "boolean") return null;
  return { type, text: text.slice(0, MAX_TYPED), isSlow };
}
