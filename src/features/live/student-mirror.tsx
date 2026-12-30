"use client";

import { useEffect } from "react";
import { FLUSH_MS, IDLE_HEARTBEAT_MS, SNAPSHOT_REFRESH_MS, type InputEvent, type LiveEvent } from "./protocol";
import { LIVE_EVENT, reportedFrom } from "./report";
import { takeSnapshot } from "./snapshot";
import { inputEventFor } from "./typing";

/** Browsers refuse (throw) a keepalive request whose body is over 64 KiB, so big bodies go without it. */
const KEEPALIVE_LIMIT = 60_000;
/** Speech played just before the page learned it is watched (right after a load) still reaches the teacher. */
const REPORTED_KEEP_MS = 5_000;

/**
 * Mounted on every real student page. While nobody watches it only sends a heartbeat;
 * once the teacher opens the live view it streams the page, pointer, clicks, scrolls,
 * typing and played speech. Fire-and-forget: a failure must never get in the student's way.
 */
export function StudentMirror({ token }: { token: string }) {
  useEffect(() => {
    let isWatched = false;
    let isDirty = true;
    let lastPath = "";
    let lastSnapshotAt = 0;
    let pointer: LiveEvent | null = null;
    let typed: InputEvent | null = null;
    let queue: LiveEvent[] = [];
    let reported: { event: LiveEvent; at: number }[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;
    let isStopped = false;

    const markDirty = () => {
      isDirty = true;
    };
    const observer = new MutationObserver(markDirty);
    observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });

    function collect(): LiveEvent[] {
      const events: LiveEvent[] = [];
      const now = Date.now();
      // A client-side navigation can land before React has touched the DOM: never trust the old picture.
      if (window.location.pathname !== lastPath) isDirty = true;
      const isDue = isDirty || now - lastSnapshotAt >= SNAPSHOT_REFRESH_MS;
      if (isDue && document.visibilityState === "visible") {
        events.push(takeSnapshot(document, window));
        observer.takeRecords();
        isDirty = false;
        lastPath = window.location.pathname;
        lastSnapshotAt = now;
      }
      if (pointer) events.push(pointer);
      if (typed) events.push(typed);
      events.push(...queue.slice(-40), ...reported.map((entry) => entry.event));
      return events;
    }

    async function flush() {
      const events = isWatched ? collect() : [];
      pointer = null;
      queue = [];
      reported = isWatched ? [] : reported.filter((entry) => Date.now() - entry.at < REPORTED_KEEP_MS);
      // Kept until sent: a new page learns it is watched only after its first heartbeat.
      if (isWatched) typed = null;
      if (events.length === 0) events.push({ type: "hello" });
      const body = JSON.stringify({ events });
      try {
        const response = await fetch(`/api/live/${token}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: body.length < KEEPALIVE_LIMIT,
        });
        const reply = (await response.json()) as { watching?: boolean };
        const nowWatched = reply.watching === true;
        if (nowWatched && !isWatched) isDirty = true;
        isWatched = nowWatched;
      } catch {
        isWatched = false;
      }
      if (!isStopped) timer = setTimeout(flush, isWatched ? FLUSH_MS : IDLE_HEARTBEAT_MS);
    }

    const onPointer = (event: PointerEvent) => {
      pointer = { type: "pointer", x: Math.round(event.clientX), y: Math.round(event.clientY) };
    };
    const onClick = (event: PointerEvent) => {
      queue.push({ type: "click", x: Math.round(event.clientX), y: Math.round(event.clientY) });
    };
    const onScroll = () => {
      queue.push({ type: "scroll", x: Math.round(window.scrollX), y: Math.round(window.scrollY) });
      // Scrolling can reveal or load content; the teacher must not be stuck on a shorter page.
      isDirty = true;
    };
    const onInput = (event: Event) => {
      isDirty = true;
      typed = inputEventFor(event.target) ?? typed;
    };
    const onReported = (event: Event) => {
      const found = reportedFrom(event);
      if (found) reported = [...reported.slice(-4), { event: found, at: Date.now() }];
    };
    document.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("pointerdown", onClick, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("input", onInput, { passive: true });
    window.addEventListener("resize", markDirty);
    window.addEventListener("popstate", markDirty);
    window.addEventListener(LIVE_EVENT, onReported);

    timer = setTimeout(flush, 300);
    return () => {
      isStopped = true;
      if (timer) clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("pointermove", onPointer);
      document.removeEventListener("pointerdown", onClick);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("input", onInput);
      window.removeEventListener("resize", markDirty);
      window.removeEventListener("popstate", markDirty);
      window.removeEventListener(LIVE_EVENT, onReported);
    };
  }, [token]);
  return null;
}
