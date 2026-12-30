const RADIUS = 31;
const LENGTH = 2 * Math.PI * RADIUS;

/** Share of good answers as a closing ring with round ends. */
export function ProgressRing({ percent }: { percent: number }) {
  return (
    <div className="relative grid size-[76px] flex-none place-items-center">
      <svg viewBox="0 0 76 76" aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx="38" cy="38" r={RADIUS} fill="none" strokeWidth="9" className="stroke-chart-review" />
        {percent ? (
          <circle
            cx="38"
            cy="38"
            r={RADIUS}
            fill="none"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - percent / 100)}
            className="stroke-chart-good transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
          />
        ) : null}
      </svg>
      <span className="text-[1.0625rem] font-bold tabular-nums tracking-tight">
        {percent}%<span className="sr-only"> dobrze</span>
      </span>
    </div>
  );
}
