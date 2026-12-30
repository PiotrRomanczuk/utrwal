"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { buttonClass } from "@/components/ui/button";

const SWIPE_PX = 50;

/** Slide thumbnails of one post; a click opens them full size in a dialog with arrows, keys and swipe. */
export function SlideGallery({ postId, slideCount, isReel }: { postId: string; slideCount: number; isReel: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const [current, setCurrent] = useState(0);
  const src = (index: number) => `/social/${postId}/${index + 1}.png`;
  const hasPrev = current > 0;
  const hasNext = current < slideCount - 1;

  function open(index: number) {
    setCurrent(index);
    dialog.current?.showModal();
  }

  function go(step: number) {
    setCurrent((index) => Math.min(slideCount - 1, Math.max(0, index + step)));
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") go(-1);
    if (event.key === "ArrowRight") go(1);
  }

  function onPointerUp(event: PointerEvent) {
    if (swipeStart.current === null) return;
    const distance = event.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(distance) >= SWIPE_PX) go(distance < 0 ? 1 : -1);
  }

  return (
    <>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {Array.from({ length: slideCount }, (_, index) => (
          <button key={index} type="button" onClick={() => open(index)} className="flex-none cursor-zoom-in" aria-label={`Slajd ${index + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG, already sized */}
            <img src={src(index)} alt="" width={144} height={isReel ? 256 : 180} loading="lazy" className="rounded-md border border-line" />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        aria-label="Podgląd slajdów"
        onKeyDown={onKeyDown}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/60"
      >
        <div className="flex h-dvh w-screen flex-col items-center justify-center gap-3 bg-black/90 p-4" onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}>
          <div className="flex w-full max-w-[720px] items-center justify-between text-white">
            <span className="font-mono text-sm" aria-live="polite">
              {current + 1} / {slideCount}
            </span>
            <div className="flex gap-1">
              <a href={src(current)} download={`slajd-${current + 1}.png`} className={buttonClass("text", "panel", "text-white")}>
                Pobierz
              </a>
              <button type="button" onClick={() => dialog.current?.close()} className={buttonClass("text", "panel", "text-white")} aria-label="Zamknij">
                ✕
              </button>
            </div>
          </div>
          <div className="flex min-h-0 w-full flex-1 items-center justify-center gap-2">
            <button type="button" onClick={() => go(-1)} disabled={!hasPrev} aria-label="Poprzedni slajd" className="hidden size-12 flex-none rounded-full bg-white/15 text-2xl text-white disabled:opacity-25 sm:block">
              ‹
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG, already sized */}
            <img
              src={src(current)}
              alt={`Slajd ${current + 1} z ${slideCount}`}
              draggable={false}
              onPointerDown={(event) => (swipeStart.current = event.clientX)}
              onPointerUp={onPointerUp}
              className="max-h-full min-h-0 max-w-full touch-pan-y select-none rounded-lg object-contain"
            />
            <button type="button" onClick={() => go(1)} disabled={!hasNext} aria-label="Następny slajd" className="hidden size-12 flex-none rounded-full bg-white/15 text-2xl text-white disabled:opacity-25 sm:block">
              ›
            </button>
          </div>
          {slideCount > 1 ? (
            <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
              {Array.from({ length: slideCount }, (_, index) => (
                <button key={index} type="button" onClick={() => setCurrent(index)} aria-label={`Pokaż slajd ${index + 1}`} aria-current={index === current} className={`flex-none rounded-md border-2 ${index === current ? "border-white" : "border-transparent opacity-60"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- generated PNG, already sized */}
                  <img src={src(index)} alt="" width={56} height={isReel ? 100 : 70} loading="lazy" className="rounded" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
