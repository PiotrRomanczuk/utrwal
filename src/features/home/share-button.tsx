"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { track } from "@/features/analytics/track";
import { trackEvent } from "@/features/stats/actions";

type Props = {
  label: string;
  path: string;
  text: string;
  /** Tag for the anonymous share counter, e.g. "result" or "parent". */
  statDetail: string;
  variant?: "primary" | "secondary";
};

/** Phone share sheet where there is one, otherwise the link goes to the clipboard. */
export function ShareButton({ label, path, text, statDetail, variant = "secondary" }: Props) {
  const [isCopied, setCopied] = useState(false);

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    void trackEvent("share", statDetail);
    track("share", { placement: statDetail });
    if (navigator.share) {
      // Closing the share sheet rejects; that is not an error worth showing.
      await navigator.share({ title: "Angielski z Piotrem", text, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    setCopied(true);
  }

  return (
    <button type="button" onClick={share} className={buttonClass(variant, "student")}>
      <Share2 size={18} aria-hidden />
      <span aria-live="polite">{isCopied ? "Link skopiowany" : label}</span>
    </button>
  );
}
