"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/**
 * The reading passage for true/false/NI: scrolls inside a card, with a fade that says "there is more" until the end.
 * `isCompact` (a follow-up statement about a text already read) shrinks the box so the question fits the first screen.
 * A long contest text is hard to read in a box, so the student can open it in full and read it with the page.
 */
export function ReadingText({ text, lang, isCompact = false }: { text: string; lang: string; isCompact?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLong, setIsLong] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const update = () => {
      setHasMore(node.scrollTop + node.clientHeight < node.scrollHeight - 4);
      if (node.scrollHeight > node.clientHeight + 4) setIsLong(true);
    };
    update();
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [text]);

  function toggle() {
    if (isExpanded) box.current?.scrollIntoView({ block: "start" });
    setIsExpanded(!isExpanded);
  }

  return (
    <section aria-label="Tekst" className="relative rounded-lg border border-line bg-surface">
      <div ref={box} className={isExpanded ? "px-4 py-3" : `${isCompact ? "max-h-[22vh]" : "max-h-[45vh]"} xl:max-h-[calc(100dvh-13rem)] overflow-y-auto px-4 py-3`}>
        <div className="label-mono mb-1.5 text-[0.8125rem]">Tekst</div>
        <div lang={lang} className="whitespace-pre-line text-pretty leading-relaxed">{text}</div>
      </div>
      {hasMore && !isExpanded ? (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-11 h-14 bg-gradient-to-t from-surface to-transparent" />
      ) : null}
      {isLong ? (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isExpanded}
          className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 border-t border-line text-small font-semibold text-accent"
        >
          {isExpanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
          {isExpanded ? "Zwiń tekst" : "Pokaż cały tekst"}
        </button>
      ) : null}
    </section>
  );
}
