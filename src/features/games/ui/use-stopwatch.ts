"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

/**
 * Seconds since `startedAt`, ticking once a second while `isRunning`. The clock counts up (no limit) and stands still
 * while the tab is hidden: when it comes back `startedAt` is moved forward by the time it was away, so every
 * "now − startedAt" read in the game (the stored time of an answer) skips that time too.
 */
export function useStopwatch(startedAt: number, setStartedAt: Dispatch<SetStateAction<number>>, isRunning: boolean): number {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!isRunning) return;
    const tick = () => {
      if (!document.hidden) setSeconds(Math.round((Date.now() - startedAt) / 1000));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [startedAt, isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    let hiddenAt: number | null = document.hidden ? Date.now() : null;
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      if (hiddenAt === null) return;
      const away = Date.now() - hiddenAt;
      hiddenAt = null;
      setStartedAt((current) => current + away);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [isRunning, setStartedAt]);

  return seconds;
}
