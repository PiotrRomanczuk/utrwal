import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import type { Theme } from "./motion";
import { badgeText } from "./site";

export const BRAND = { name: "Angielski z Piotrem" } as const;

type Props = { theme: Theme; label: string; children: ReactNode };

/**
 * 9:16 canvas with the platform UI zones left empty: top 220 px, bottom 320 px, right 120 px.
 * Content lives in 64–960 × 220–1600, like the feed slides' reel variant.
 */
export function ReelFrame({ theme, label, children }: Props) {
  return (
    <AbsoluteFill className={`${theme === "dark" ? "theme-dark" : ""} bg-paper font-sans text-ink`}>
      <div className="absolute bottom-0 left-[44px] top-0 w-[3px] bg-margin" />
      <div className="absolute left-[96px] right-[120px] top-[230px] font-mono text-[34px] font-medium uppercase tracking-[0.08em] text-ink-2">{label}</div>
      <div className="absolute bottom-[320px] left-[96px] right-[120px] top-[310px] flex flex-col justify-center">{children}</div>
      <div className="absolute bottom-[340px] left-[96px] font-display text-[34px] font-bold text-ink-2">{BRAND.name}</div>
    </AbsoluteFill>
  );
}

/** Accent pill with the site address (the handle while the site is off); the reels' last beat before the loop. */
export function SiteBadge({ opacity = 1 }: { opacity?: number }) {
  return (
    <p className="w-fit rounded-xl bg-accent px-7 py-4 font-mono text-[38px] font-medium text-on-accent" style={{ opacity }}>
      {badgeText()}
    </p>
  );
}

/** Headline size for a single word: full size up to 10 letters, then scaled to stay inside the 864 px column. */
/** Font size for a line of text: the first step whose character limit fits, else the last size. */
export function textSize(text: string, steps: ReadonlyArray<readonly [number, number]>): number {
  return (steps.find(([limit]) => text.length <= limit) ?? steps[steps.length - 1])[1];
}

export function wordSize(word: string, max: number): number {
  return Math.round(word.length <= 10 ? max : Math.max(max * 0.55, (max * 10) / word.length));
}
