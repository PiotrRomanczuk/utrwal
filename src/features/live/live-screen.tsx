"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Click, Point } from "./live-state";
import type { SnapshotEvent } from "./protocol";
import { lockViewerFrame, prepareForViewer } from "./snapshot";

type Props = { snapshot: SnapshotEvent | null; pointer: Point | null; clicks: Click[]; scroll: Point | null; isFullscreen?: boolean };

/**
 * The student's page at her viewport size, scaled to fit, with her pointer and taps drawn on top.
 * In the panel it only shrinks to the column width; full screen fits both sides and may enlarge.
 */
export function LiveScreen({ snapshot, pointer, clicks, scroll, isFullscreen = false }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const lastHtml = useRef("");
  const wanted = useRef<Point>({ x: 0, y: 0 });
  const sizeWatch = useRef<ResizeObserver | null>(null);

  const width = snapshot?.width ?? 390;
  const height = snapshot?.height ?? 760;

  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const fit = () =>
      setScale(isFullscreen ? Math.min(node.clientWidth / width, node.clientHeight / height) : Math.min(1, node.clientWidth / width));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width, height, isFullscreen]);

  useEffect(() => {
    const doc = frame.current?.contentDocument;
    const win = doc?.defaultView;
    if (!doc || !win || !snapshot) return;
    // A snapshot message also resets `scroll`, so it is always the newest position.
    const target = scroll ?? { x: snapshot.scrollX, y: snapshot.scrollY };
    wanted.current = target;
    if (snapshot.html === lastHtml.current) {
      win.scrollTo(target.x, target.y);
      return;
    }
    lastHtml.current = snapshot.html;
    lockViewerFrame(doc);
    const prepared = prepareForViewer(snapshot.html, window.location.origin);
    // Replacing in place keeps the cached stylesheet, so the picture does not flash on every change.
    const parsed = new DOMParser().parseFromString(prepared, "text/html");
    doc.documentElement.replaceWith(doc.importNode(parsed.documentElement, true));
    // The new document gets its styles and fonts over the next frames and grows meanwhile; a scroll
    // made before that is clamped short, so the wanted position is re-applied whenever its size changes.
    sizeWatch.current?.disconnect();
    sizeWatch.current = new win.ResizeObserver(() => win.scrollTo(wanted.current.x, wanted.current.y));
    sizeWatch.current.observe(doc.documentElement);
  }, [snapshot, scroll]);

  useEffect(() => () => sizeWatch.current?.disconnect(), []);

  return (
    <div ref={box} className={isFullscreen ? "flex min-h-0 w-full flex-1 items-center justify-center" : "w-full"}>
      {/* Takes the scaled size in the layout; the real-size screen inside is scaled from its top-left corner. */}
      <div className="relative flex-none" style={{ width: width * scale, height: height * scale }}>
        <div className="absolute left-0 top-0 origin-top-left overflow-hidden rounded-xl border border-line-strong bg-sunken" style={{ width, height, transform: `scale(${scale})` }}>
          <iframe ref={frame} title="Ekran ucznia" sandbox="allow-same-origin" className="block border-0 bg-surface" style={{ width, height }} />
          {snapshot ? null : (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-ink-2">Czekam na obraz z telefonu ucznia…</div>
          )}
          {pointer ? (
            <div
              className="pointer-events-none absolute z-10 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow-md"
              style={{ left: pointer.x, top: pointer.y }}
            />
          ) : null}
          {clicks.map((click) => (
            <div
              key={click.id}
              className="live-ripple pointer-events-none absolute z-10 size-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-accent"
              style={{ left: click.x, top: click.y }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
