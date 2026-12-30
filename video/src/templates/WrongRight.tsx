import { useCurrentFrame } from "remotion";
import { progress, type Theme } from "../motion";
import { ReelFrame } from "../reel-frame";

export type WrongRightProps = { wrong: string; right: string; why: string; topic: string; theme: Theme };

export const WRONG_RIGHT_SECONDS = 7.5;

/**
 * "Źle / dobrze" (reels spec 2026-10-13): the wrong sentence is already on screen at 0 s (thumb-stopper),
 * 1.5 s red strike + ✗, 3.0 s it leaves upwards and the right one comes in, 4.0 s green underline + ✓,
 * 5.5 s one-line rule; the logo outro then loops back to the first frame.
 */
/**
 * A line drawn left to right through wrapped text: a background on the inline text itself, so it runs
 * line by line (an absolutely positioned bar would sit between the lines of a two-line sentence).
 */
function drawnLine(color: string, progressValue: number, offsetY: string, thickness: number) {
  return {
    backgroundImage: `linear-gradient(${color}, ${color})`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: `0 ${offsetY}`,
    backgroundSize: `${100 * progressValue}% ${thickness}px`,
  };
}

export function WrongRight({ wrong, right, why, topic, theme }: WrongRightProps) {
  const frame = useCurrentFrame();
  const strike = progress(frame, 1.5, 0.5);
  const swap = progress(frame, 3.0);
  const underline = progress(frame, 4.0, 0.5);
  const note = progress(frame, 5.5);
  const after = swap;

  return (
    <ReelFrame theme={theme} label={topic}>
      <div className="grid">
        <div className="[grid-area:1/1]" style={{ opacity: 1 - after, transform: `translateY(${-40 * after}px)` }}>
          <div className="mb-8 font-mono text-[46px] font-medium uppercase tracking-[0.06em] text-bad" style={{ opacity: strike }}>
            ✗ źle
          </div>
          <p className="font-display text-[112px] font-extrabold leading-[1.12] tracking-[-0.02em]">
            <span style={drawnLine("var(--color-bad)", strike, "58%", 12)}>{wrong}</span>
          </p>
        </div>
        <div className="[grid-area:1/1]" style={{ opacity: after, transform: `translateY(${40 * (1 - swap)}px)` }}>
          <div className="mb-8 font-mono text-[46px] font-medium uppercase tracking-[0.06em] text-ok" style={{ opacity: underline }}>
            ✓ dobrze
          </div>
          <p className="font-display text-[112px] font-extrabold leading-[1.12] tracking-[-0.02em]">
            <span style={drawnLine("var(--color-ok)", underline, "100%", 14)}>{right}</span>
          </p>
        </div>
      </div>
      <p className="mt-20 rounded-2xl bg-hl px-10 py-8 text-[56px] font-semibold leading-snug text-[#15171c]" style={{ opacity: note, transform: `translateY(${24 * (1 - note)}px)` }}>
        {why}
      </p>
    </ReelFrame>
  );
}
