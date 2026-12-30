import type { SnapshotEvent, TeacherMessage } from "./protocol";

export type Click = { id: number; x: number; y: number };
export type Point = { x: number; y: number };
export type Typed = { field: string; value: string; at: number };
export type Played = { text: string; isSlow: boolean; at: number };

export type LiveState = {
  isConnected: boolean;
  isOnline: boolean;
  lastSeenAt: number | null;
  snapshot: SnapshotEvent | null;
  /** Teacher-clock time the picture was taken (approximately: receipt minus replay age). */
  snapshotAt: number | null;
  pointer: Point | null;
  scroll: Point | null;
  clicks: Click[];
  typed: Typed | null;
  played: Played | null;
};

export const initialLiveState: LiveState = {
  isConnected: false,
  isOnline: false,
  lastSeenAt: null,
  snapshot: null,
  snapshotAt: null,
  pointer: null,
  scroll: null,
  clicks: [],
  typed: null,
  played: null,
};

/** Fold one message from the stream into the view state; `now` is the teacher's clock. */
export function applyLive(state: LiveState, message: TeacherMessage, id: number, now: number): LiveState {
  switch (message.type) {
    case "status":
      return { ...state, isOnline: message.isOnline, lastSeenAt: message.lastSeenAt };
    case "snapshot": {
      const { ageMs = 0, ...snapshot } = message;
      // Typing belongs to a page; after she moves on, the old answer would only confuse.
      const typed = state.snapshot && state.snapshot.path !== snapshot.path ? null : state.typed;
      return { ...state, isOnline: true, snapshot, snapshotAt: now - ageMs, scroll: { x: snapshot.scrollX, y: snapshot.scrollY }, typed };
    }
    case "pointer":
      return { ...state, isOnline: true, pointer: { x: message.x, y: message.y } };
    case "scroll":
      return { ...state, isOnline: true, scroll: { x: message.x, y: message.y } };
    case "click":
      return { ...state, isOnline: true, pointer: { x: message.x, y: message.y }, clicks: [...state.clicks.slice(-5), { id, x: message.x, y: message.y }] };
    case "input":
      return { ...state, isOnline: true, typed: { field: message.field, value: message.value, at: now } };
    case "audio":
      return { ...state, isOnline: true, played: { text: message.text, isSlow: message.isSlow, at: now } };
    default:
      return state;
  }
}

/** "sprzed 3 s" / "sprzed 2 min" once the picture is older than `staleAfterMs`, otherwise null. */
export function snapshotAgeLabel(snapshotAt: number | null, now: number, staleAfterMs: number): string | null {
  if (snapshotAt === null) return null;
  const ageMs = now - snapshotAt;
  if (ageMs <= staleAfterMs) return null;
  const seconds = Math.floor(ageMs / 1000);
  return seconds < 60 ? `sprzed ${seconds} s` : `sprzed ${Math.floor(seconds / 60)} min`;
}
