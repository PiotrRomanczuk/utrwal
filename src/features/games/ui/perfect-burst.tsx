const RAYS = ["rotate-0", "rotate-45", "rotate-90", "rotate-135", "rotate-180", "rotate-225", "rotate-270", "rotate-315"];

/** One quiet burst behind a score without mistakes; decoration only, gone when motion is reduced. */
export function PerfectBurst() {
  return (
    <span aria-hidden data-testid="perfect-burst" className="pointer-events-none absolute inset-0 -z-10 motion-reduce:hidden">
      {RAYS.map((rotation) => (
        <span key={rotation} className={`absolute left-1/2 top-1/2 ${rotation}`}>
          <span className="block h-7 w-1.5 -translate-x-1/2 animate-burst rounded-full bg-accent" />
        </span>
      ))}
    </span>
  );
}
