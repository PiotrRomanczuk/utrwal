"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CloudflareBeacon } from "@/components/CloudflareBeacon";
import { TrackCampaign } from "@/features/stats/track-campaign";
import { captureAttribution } from "./attribution";
import { Clarity } from "./clarity";
import { NEEDS_CONSENT } from "./config";
import { CookieBanner } from "./cookie-banner";
import { GoogleAnalytics } from "./ga";
import { isPublicPath } from "./public-paths";

/** Link to an untracked page: a full page load, so GA4, Clarity and the beacon die with this document. */
function leaveTrackedPages(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest("a");
  if (!link || link.target === "_blank") return;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin || isPublicPath(url.pathname)) return;
  // Capture on document runs before React's listener on the root, so next/link never sees this click.
  event.preventDefault();
  event.stopPropagation();
  window.location.assign(url.href);
}

/**
 * The one gate for everything that reports a visit. These scripts stay alive across client-side navigation and
 * report it, while students (many of them minors) have their token in the address, so they run only in a
 * document that opened on a public page, and that document can never reach an untracked page:
 * - a link out is a full page load (above),
 * - a document opened on a student page never starts them, even after a client-side move to a public page,
 * - any other way out (a programmatic push) reloads at once, as a backstop.
 */
export function PublicTrackers({ nonce }: { nonce?: string }) {
  const pathname = usePathname();
  const [startedPublic] = useState(() => isPublicPath(pathname));
  const isHere = startedPublic && isPublicPath(pathname);

  useEffect(() => {
    if (!startedPublic) return;
    document.addEventListener("click", leaveTrackedPages, { capture: true });
    return () => document.removeEventListener("click", leaveTrackedPages, { capture: true });
  }, [startedPublic]);

  useEffect(() => {
    if (startedPublic && !isPublicPath(pathname)) window.location.reload();
  }, [startedPublic, pathname]);

  useEffect(() => {
    if (isHere) captureAttribution();
  }, [isHere]);

  if (!isHere) return null;
  return (
    <>
      <CloudflareBeacon />
      <TrackCampaign />
      {NEEDS_CONSENT ? (
        <>
          <GoogleAnalytics nonce={nonce} />
          <Clarity nonce={nonce} />
          <CookieBanner />
        </>
      ) : null}
    </>
  );
}
