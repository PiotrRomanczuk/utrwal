/**
 * Shown while a student page streams in. Production sits behind a home tunnel, so a tap on LTE
 * can wait a few hundred ms; without this the old screen just sat there and invited a second tap.
 * The header is real content from the first frame (brand, no blank bar); only the pulsing
 * blocks fade in after a short delay so fast navigations never flash a skeleton.
 */
export default function StudentLoading() {
  const block = "rounded-md bg-line motion-safe:animate-pulse";
  return (
    <div role="status" aria-label="Ładowanie" className="flex flex-1 flex-col">
      <header className="flex items-center gap-2 border-b border-line bg-surface px-5 py-3.5 font-display text-lg font-extrabold tracking-[-0.01em]">
        <span aria-hidden className="h-[18px] w-3 -skew-x-12 rounded-[2px] border-[1.5px] border-ink bg-hl" />
        Lesson Notes
      </header>
      <div className="mx-auto flex w-full max-w-[760px] animate-enter flex-col gap-6 px-5 pt-7 [animation-delay:180ms]">
        <div className={`${block} h-4 w-40`} />
        <div className={`${block} h-11 w-3/4`} />
        <div className={`${block} h-36 w-full rounded-lg`} />
        <div className={`${block} h-14 w-full`} />
        <div className={`${block} h-14 w-full`} />
      </div>
    </div>
  );
}
