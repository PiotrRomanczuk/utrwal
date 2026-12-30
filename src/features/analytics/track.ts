"use client";

import { attributionParams } from "./attribution";

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
    clarity?: (...args: unknown[]) => void;
  }
}

/** Mark test_finish, subscribe, lesson_inquiry and phone_click as key events in GA4 (Admin → Key events). */
export type TrackedEvent = "test_start" | "test_finish" | "subscribe" | "share" | "lesson_inquiry" | "phone_click" | "cta_click";

/** Without consent, or off the public pages, gtag is not loaded and the call does nothing. */
export function track(event: TrackedEvent, params: Record<string, string> = {}) {
  window.gtag?.("event", event, { ...attributionParams(), ...params });
}
