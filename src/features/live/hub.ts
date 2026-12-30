import { ONLINE_WINDOW_MS, type LiveEvent, type SnapshotEvent, type StatusMessage, type TeacherMessage } from "./protocol";

/**
 * In-memory relay between one student's browser and the teacher's live view.
 * The app runs as a single process on uwh, so nothing is persisted: a restart
 * just drops the current picture and the student's next flush rebuilds it.
 */
type Send = (message: TeacherMessage) => void;

type Room = {
  watchers: Set<Send>;
  lastSnapshot: SnapshotEvent | null;
  lastSnapshotAt: number;
  lastSeenAt: number | null;
};

export type LiveHub = {
  /** Student side: deliver events; returns whether anyone is watching. */
  publish: (studentId: string, events: LiveEvent[], now?: number) => boolean;
  /** Teacher side: receive events until the returned function is called. */
  subscribe: (studentId: string, send: Send, now?: number) => () => void;
  isWatched: (studentId: string) => boolean;
  status: (studentId: string, now?: number) => StatusMessage;
};

export function createLiveHub(): LiveHub {
  const rooms = new Map<string, Room>();

  function room(studentId: string): Room {
    let found = rooms.get(studentId);
    if (!found) {
      found = { watchers: new Set(), lastSnapshot: null, lastSnapshotAt: 0, lastSeenAt: null };
      rooms.set(studentId, found);
    }
    return found;
  }

  function status(studentId: string, now = Date.now()): StatusMessage {
    const { lastSeenAt } = room(studentId);
    return { type: "status", isOnline: lastSeenAt !== null && now - lastSeenAt < ONLINE_WINDOW_MS, lastSeenAt };
  }

  return {
    publish(studentId, events, now = Date.now()) {
      const current = room(studentId);
      const wasOnline = status(studentId, now).isOnline;
      current.lastSeenAt = now;
      for (const event of events) {
        if (event.type === "snapshot") {
          current.lastSnapshot = event;
          current.lastSnapshotAt = now;
        }
      }
      const toSend: TeacherMessage[] = wasOnline ? [] : [status(studentId, now)];
      toSend.push(...events.filter((event) => event.type !== "hello"));
      for (const send of current.watchers) for (const message of toSend) send(message);
      return current.watchers.size > 0;
    },
    subscribe(studentId, send, now = Date.now()) {
      const current = room(studentId);
      current.watchers.add(send);
      send(status(studentId, now));
      if (current.lastSnapshot) send({ ...current.lastSnapshot, ageMs: Math.max(0, now - current.lastSnapshotAt) });
      return () => {
        current.watchers.delete(send);
      };
    },
    isWatched: (studentId) => room(studentId).watchers.size > 0,
    status,
  };
}

// One hub per process, kept on globalThis so dev-mode module reloads share it.
const HUB_KEY = Symbol.for("lesson-notes.live-hub");
type HubHolder = { [HUB_KEY]?: LiveHub };

export function liveHub(): LiveHub {
  const holder = globalThis as HubHolder;
  holder[HUB_KEY] ??= createLiveHub();
  return holder[HUB_KEY];
}
