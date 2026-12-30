import type { RangeDays } from "../summary";

const RANGES: readonly { days: RangeDays; label: string }[] = [{ days: 7, label: "Tydzień" }, { days: 14, label: "2 tygodnie" }];

/** Segmented control: a glass thumb slides under the chosen range. */
export function RangeSwitch({ value, onChange }: { value: RangeDays; onChange: (days: RangeDays) => void }) {
  return (
    <div role="group" aria-label="Zakres wykresu" className="relative grid grid-cols-2 rounded-full bg-ink/8 p-1">
      <span
        aria-hidden
        className={`glass-thumb absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none ${value === 14 ? "translate-x-full" : ""}`}
      />
      {RANGES.map(({ days, label }) => (
        <button key={days} type="button" aria-pressed={value === days} onClick={() => onChange(days)} className="relative min-h-11 rounded-full text-[0.9375rem] font-semibold lg:min-h-9">
          {label}
        </button>
      ))}
    </div>
  );
}
