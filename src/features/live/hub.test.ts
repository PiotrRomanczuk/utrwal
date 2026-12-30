import { describe, expect, it } from "vitest";
import { createLiveHub } from "./hub";
import type { SnapshotEvent, TeacherMessage } from "./protocol";

const snapshot: SnapshotEvent = { type: "snapshot", path: "/u/t", html: "<html></html>", width: 390, height: 844, scrollX: 0, scrollY: 0 };

describe("live hub", () => {
  it("tells the student nobody is watching until a teacher subscribes", () => {
    const hub = createLiveHub();
    expect(hub.publish("s1", [{ type: "hello" }])).toBe(false);
    const stop = hub.subscribe("s1", () => undefined);
    expect(hub.publish("s1", [{ type: "hello" }])).toBe(true);
    stop();
    expect(hub.publish("s1", [{ type: "hello" }])).toBe(false);
  });

  it("replays the last snapshot and status to a teacher who joins late", () => {
    const hub = createLiveHub();
    hub.publish("s1", [snapshot], 1_000);
    const received: TeacherMessage[] = [];
    hub.subscribe("s1", (message) => received.push(message), 2_000);
    expect(received).toEqual([{ type: "status", isOnline: true, lastSeenAt: 1_000 }, { ...snapshot, ageMs: 1_000 }]);
  });

  it("forwards pointer and click events but not heartbeats", () => {
    const hub = createLiveHub();
    const received: TeacherMessage[] = [];
    hub.subscribe("s1", (message) => received.push(message), 0);
    received.length = 0;
    hub.publish("s1", [{ type: "hello" }, { type: "pointer", x: 10, y: 20 }, { type: "click", x: 10, y: 20 }], 5);
    expect(received.map((message) => message.type)).toEqual(["status", "pointer", "click"]);
    expect(received[0]).toEqual({ type: "status", isOnline: true, lastSeenAt: 5 });
  });

  it("relays typing and played speech to the teacher as they happen", () => {
    const hub = createLiveHub();
    const received: TeacherMessage[] = [];
    hub.subscribe("s1", (message) => received.push(message), 0);
    hub.publish("s1", [{ type: "hello" }], 1);
    received.length = 0;
    hub.publish(
      "s1",
      [
        { type: "input", field: "Twoja odpowiedź", value: "she used to" },
        { type: "audio", text: "cardiovascular", isSlow: true },
      ],
      2,
    );
    expect(received).toEqual([
      { type: "input", field: "Twoja odpowiedź", value: "she used to" },
      { type: "audio", text: "cardiovascular", isSlow: true },
    ]);
  });

  it("reports the student offline after the online window", () => {
    const hub = createLiveHub();
    hub.publish("s1", [{ type: "hello" }], 0);
    expect(hub.status("s1", 5_000).isOnline).toBe(true);
    expect(hub.status("s1", 60_000).isOnline).toBe(false);
    expect(hub.status("nobody").isOnline).toBe(false);
  });

  it("keeps students apart", () => {
    const hub = createLiveHub();
    const received: TeacherMessage[] = [];
    hub.subscribe("s1", (message) => received.push(message));
    hub.publish("s2", [snapshot]);
    expect(received.some((message) => message.type === "snapshot")).toBe(false);
  });
});
