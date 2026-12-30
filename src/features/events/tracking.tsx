"use client";

import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import { trackStudentEvent } from "./actions";
import type { StudentEventName, StudentEventProps } from "./catalog";

type Track = <N extends StudentEventName>(name: N, props: StudentEventProps<N>, lessonId?: string) => void;

const TokenContext = createContext<string | null>(null);

/** Student pages only; outside it (teacher panel, landing) tracking is a no-op. */
export function TrackingProvider({ token, children }: { token: string; children: ReactNode }) {
  return <TokenContext.Provider value={token}>{children}</TokenContext.Provider>;
}

export function useTrack(): Track {
  const token = useContext(TokenContext);
  return useCallback<Track>(
    (name, props, lessonId) => {
      if (!token) return;
      // Fire and forget: a failed save must never get in the student's way.
      void trackStudentEvent(token, name, props, lessonId).catch(() => undefined);
    },
    [token],
  );
}

/** Reports one event when the page mounts (once, even under StrictMode's double effects). */
export function TrackOnMount<N extends StudentEventName>({ name, props, lessonId }: { name: N; props: StudentEventProps<N>; lessonId?: string }) {
  const track = useTrack();
  const isSent = useRef(false);
  useEffect(() => {
    if (isSent.current) return;
    isSent.current = true;
    track(name, props, lessonId);
  }, [track, name, props, lessonId]);
  return null;
}

/** One per page load; the server ignores it when the last session started under 30 minutes ago. */
export function SessionStart() {
  const track = useTrack();
  const isSent = useRef(false);
  useEffect(() => {
    if (isSent.current) return;
    isSent.current = true;
    track("session_start", { device: window.matchMedia("(pointer: coarse)").matches ? "mobile" : "desktop" });
  }, [track]);
  return null;
}
