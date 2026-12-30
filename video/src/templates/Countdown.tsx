import { useCurrentFrame } from "remotion";
import { at, progress, type Theme } from "../motion";
import { ReelFrame, SiteBadge } from "../reel-frame";

export type CountdownProps = { days: number; caption: string; task: string; topic: string; theme: Theme };

export const COUNTDOWN_SECONDS = 6.5;
const TICKS = 3;

/**
 * "Odliczanie" (reels spec 2026-10-13): from 0 s the number stands at days + 3 with its caption,
 * from 1.0 s it ticks down by one every 0.5 s to `days`, 3.0 s today's task, 5.0 s site badge,
 * then the logo outro loops back to days + 3.
 */
export function Countdown({ days, caption, task, topic, theme }: CountdownProps) {
  const frame = useCurrentFrame();
  const ticked = Math.min(TICKS, Math.max(0, Math.floor((frame - at(1.0)) / at(0.5)) + 1));
  const shownDays = days + TICKS - ticked;
  const tick = ticked > 0 ? progress(frame, 1.0 + (ticked - 1) * 0.5) : 1;
  const taskIn = progress(frame, 3.0);
  const badge = progress(frame, 5.0);

  return (
    <ReelFrame theme={theme} label={topic}>
      <p className="font-display text-[320px] font-extrabold leading-[0.9] tracking-[-0.04em] tabular-nums" style={{ transform: `translateY(${-24 * (1 - tick)}px)` }}>
        {shownDays}
      </p>
      <p className="mt-6 text-[60px] font-semibold leading-tight text-ink-2">{caption}</p>
      <p className="mt-16 rounded-2xl bg-hl px-10 py-8 text-[60px] font-semibold leading-snug text-[#15171c]" style={{ opacity: taskIn, transform: `translateY(${24 * (1 - taskIn)}px)` }}>
        {task}
      </p>
      <div className="mt-14">
        <SiteBadge opacity={badge} />
      </div>
    </ReelFrame>
  );
}
