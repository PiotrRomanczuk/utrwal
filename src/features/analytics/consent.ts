"use client";

import { useSyncExternalStore } from "react";

/** null = no choice yet, so the banner shows. */
export type Consent = "granted" | "denied" | null;

const STORAGE_KEY = "cookie-consent";
const CHANGE_EVENT = "consent-change";
const OPEN_EVENT = "consent-open";

/** Fallback when localStorage is blocked: the choice then lasts until the page reloads. */
let memory: Consent = null;

function read(): Consent {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function setConsent(value: Exclude<Consent, null>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Private window or blocked storage: `memory` below keeps the choice.
  }
  memory = value;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** "denied" on the server, so nothing that needs consent renders before hydration. */
export function useConsent(): Consent {
  return useSyncExternalStore(subscribe, () => read() ?? memory, () => "denied");
}

/** The footer's "Ustawienia cookies" reopens the banner. */
export function openConsentBanner() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function onConsentBannerOpen(handler: () => void) {
  window.addEventListener(OPEN_EVENT, handler);
  return () => window.removeEventListener(OPEN_EVENT, handler);
}
