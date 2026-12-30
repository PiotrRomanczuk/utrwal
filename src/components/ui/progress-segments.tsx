export type SegmentState = "done" | "review" | "current" | "todo";

const colors: Record<SegmentState, string> = {
  done: "bg-accent",
  review: "bg-rev",
  current: "bg-line-strong",
  todo: "bg-line",
};

const isAnswered = (state: SegmentState) => state === "done" || state === "review";

/** An answered segment fills from the left. The text counter is the source of truth; segment colour is an extra. */
export function ProgressSegments({ segments, position }: { segments: SegmentState[]; position: number }) {
  return (
    <div className="flex flex-1 items-center gap-3">
      <div className="flex flex-1 gap-1" aria-hidden>
        {segments.map((state, index) => (
          <span key={index} className="h-2 flex-1 overflow-hidden rounded-[2px] bg-line">
            <span className={`block size-full origin-left transition-colors duration-(--motion-base) ${colors[state]} ${isAnswered(state) ? "animate-grow" : ""}`} />
          </span>
        ))}
      </div>
      <span className="flex-none pr-2 font-mono text-sm font-medium">
        {position}/{segments.length}
      </span>
    </div>
  );
}
