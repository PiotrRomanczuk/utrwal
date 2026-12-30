"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { AnswerKey } from "./answer-key";
import { LiveActivity, useNow } from "./live-activity";
import { LiveScreen } from "./live-screen";
import { applyLive, initialLiveState, snapshotAgeLabel, type LiveState } from "./live-state";
import { STALE_AFTER_MS, type TeacherMessage } from "./protocol";

const RIPPLE_MS = 700;
const neverChanges = () => () => {};

/** Teacher side: subscribe to one student's stream and draw what arrives. */
export function LiveView({ studentId, firstName }: { studentId: string; firstName: string }) {
  const [state, setState] = useState<LiveState>(initialLiveState);
  const now = useNow();
  const stage = useRef<HTMLDivElement>(null);
  const [isFullscreen, setFullscreen] = useState(false);
  // iPhone Safari has no element full screen; the button only appears where it works (never on the server).
  const canFullscreen = useSyncExternalStore(neverChanges, () => document.fullscreenEnabled, () => false);

  useEffect(() => {
    // Esc and the browser's own controls leave full screen too, so follow the document, not the button.
    const sync = () => setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.current?.requestFullscreen();
  }

  useEffect(() => {
    let nextId = 1;
    const source = new EventSource(`/api/live-watch/${studentId}`);
    source.onopen = () => setState((current) => ({ ...current, isConnected: true }));
    source.onerror = () => setState((current) => ({ ...current, isConnected: false }));
    source.onmessage = (event) => {
      const message = JSON.parse(event.data) as TeacherMessage;
      const id = nextId++;
      const receivedAt = Date.now();
      setState((current) => applyLive(current, message, id, receivedAt));
      if (message.type === "click") {
        setTimeout(() => setState((current) => ({ ...current, clicks: current.clicks.filter((click) => click.id !== id) })), RIPPLE_MS);
      }
    };
    return () => source.close();
  }, [studentId]);

  const status = !state.isConnected ? "Łączę…" : state.isOnline ? "Na stronie teraz" : state.lastSeenAt ? "Nieaktywna, ostatni ruch " + new Date(state.lastSeenAt).toLocaleTimeString("pl-PL") : "Nie otworzyła jeszcze swojego linku";
  const dot = state.isConnected && state.isOnline ? "bg-ok" : "bg-line-strong";
  const age = snapshotAgeLabel(state.snapshotAt, now, STALE_AFTER_MS);

  return (
    <div className="flex flex-col gap-4">
      <div ref={stage} className={`flex flex-col gap-4 ${isFullscreen ? "h-full bg-bg p-4" : ""}`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem] text-ink-2">
          <span className="inline-flex items-center gap-2">
            <span className={`inline-block size-2.5 rounded-full ${dot}`} aria-hidden />
            {status}
          </span>
          {state.snapshot ? (
            <span className="font-mono text-[0.8125rem]">
              {state.snapshot.path} · {state.snapshot.width}×{state.snapshot.height}
            </span>
          ) : null}
          {age ? <span className="rounded-sm bg-hl px-1.5 font-mono text-[0.8125rem] text-ink">Obraz {age}</span> : null}
          {canFullscreen ? (
            <button type="button" onClick={toggleFullscreen} className={buttonClass("secondary", "panel", "ml-auto text-[0.875rem]")}>
              {isFullscreen ? <Minimize2 size={16} aria-hidden /> : <Maximize2 size={16} aria-hidden />}
              {isFullscreen ? "Zamknij pełny ekran" : "Pełny ekran"}
            </button>
          ) : null}
        </div>
        <LiveScreen snapshot={state.snapshot} pointer={state.pointer} clicks={state.clicks} scroll={state.scroll} isFullscreen={isFullscreen} />
        <LiveActivity typed={state.typed} played={state.played} />
        <AnswerKey html={state.snapshot?.html} />
      </div>
      <p className="text-[0.875rem] text-ink-2">
        {firstName} nic nie widzi i nic się tu nie zapisuje. Obraz leci tylko, gdy ta strona jest otwarta.
      </p>
    </div>
  );
}
