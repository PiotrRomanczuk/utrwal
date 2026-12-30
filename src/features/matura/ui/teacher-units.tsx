import type { BookUnit } from "../book";
import type { ErrorRow } from "../diagnosis";
import { setUnitStatus } from "../actions";
import type { UnitStatus } from "../status";
import { STATUS_LABELS, StatusPill } from "./status-pill";

const SETTABLE: UnitStatus[] = ["new", "lesson", "practice", "mastered", "review"];

/** One click per change: each status is its own submit button. */
export function UnitStatusList({ studentId, book }: { studentId: string; book: BookUnit[] }) {
  const action = setUnitStatus.bind(null, studentId);
  return (
    <section>
      <h2 className="section-title text-xl">Status działów</h2>
      {book.map((unit) => (
        <form key={unit.id} action={action} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line py-2.5">
          <input type="hidden" name="unitId" value={unit.id} />
          <span className="w-10 font-mono text-[0.8125rem] text-ink-2">{unit.id}</span>
          <span className="min-w-0 flex-1 basis-[200px]">{unit.title}</span>
          <StatusPill status={unit.status} passPct={unit.passPct} />
          <div className="flex flex-wrap gap-1">
            {SETTABLE.filter((status) => status !== unit.status).map((status) => (
              <button key={status} type="submit" name="status" value={status} className="min-h-8 cursor-pointer rounded-md border border-line px-2 text-[0.75rem] text-ink-2 hover:border-line-strong hover:text-ink">
                {STATUS_LABELS[status]}
              </button>
            ))}
          </div>
        </form>
      ))}
    </section>
  );
}

export function ErrorList({ errors }: { errors: ErrorRow[] }) {
  return (
    <section>
      <h2 className="section-title text-xl">Najczęstsze błędy</h2>
      {errors.length ? (
        errors.map((error) => (
          <div key={error.reason} className="flex items-start justify-between gap-4 border-b border-line py-3">
            <div className="flex flex-col gap-0.5">
              <strong className="font-semibold leading-snug">{error.reason}</strong>
              <span className="font-reading text-[0.9375rem] text-ink-2">{error.example}</span>
            </div>
            <div className="flex flex-col items-end font-mono text-[0.8125rem]">
              <span>{error.count}×</span>
              <span className="text-ink-2">{error.unitId}</span>
            </div>
          </div>
        ))
      ) : (
        <p className="pt-3 text-ink-2">Jeszcze nie ma błędnych odpowiedzi.</p>
      )}
    </section>
  );
}
