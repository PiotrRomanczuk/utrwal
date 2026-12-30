"use client";

import { useEffect } from "react";
import { trackEvent } from "./actions";

// One count per tagged address, even when React runs the effect twice (Strict Mode) or the footer remounts.
let countedUrl: string | null = null;

/** Counts an entry from a tagged link (bio, post); plain visits are Cloudflare's job. Stores nothing. */
export function TrackCampaign() {
  useEffect(() => {
    const url = window.location.href;
    if (countedUrl === url || !new URLSearchParams(window.location.search).has("utm_source")) return;
    countedUrl = url;
    void trackEvent("campaign_visit");
  }, []);
  return null;
}
