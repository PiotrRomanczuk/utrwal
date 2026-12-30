import Link from "next/link";
import { Check, Circle, CircleArrowRight } from "lucide-react";
import type { ProgramStep } from "@/db/queries/program";
import { formatDayMonth } from "@/lib/dates";
import { addProgramStep, setProgramStepDone, updateProgramStep } from "./actions";
import { ProgramStepForm } from "./program-step-form";

type LessonOption = { id: string; lessonDate: string; title: string };
type Props = { studentId: string; steps: ProgramStep[]; lessons: LessonOption[] };

/** The student's programme: done steps, the next one the nightly preparation will pick, and the rest. */
export function ProgramSection({ studentId, steps, lessons }: Props) {
  const nextId = steps.find((step) => !step.doneAt)?.id;
  const doneCount = steps.filter((step) => step.doneAt).length;
  return (
    <section aria-label="Program" className="flex flex-col">
      <div className="section-title flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-xl">Program</h2>
        {steps.length ? <span className="font-mono text-xs text-ink-2">{doneCount}/{steps.length} zrobione</span> : null}
      </div>
      {steps.length ? (
        <ol className="flex flex-col">
          {steps.map((step) => (
            <StepRow key={step.id} studentId={studentId} step={step} isNext={step.id === nextId} lessons={lessons} />
          ))}
        </ol>
      ) : (
        <p className="py-3 text-[0.9375rem] text-ink-2">Brak kroków. Dodaj pierwszy poniżej albo wgraj plik: npm run db:seed-programs.</p>
      )}
      <details className="mt-2">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-accent">Dodaj krok</summary>
        <ProgramStepForm idPrefix="step-new" action={addProgramStep.bind(null, studentId)} lessons={lessons} submitLabel="Dodaj krok" />
      </details>
    </section>
  );
}

type RowProps = { studentId: string; step: ProgramStep; isNext: boolean; lessons: LessonOption[] };

function StepRow({ studentId, step, isNext, lessons }: RowProps) {
  const isDone = step.doneAt !== null;
  const details = [step.grammar, step.theme].filter(Boolean).join(" · ");
  return (
    <li className={`border-b border-line py-2.5 ${isNext ? "bg-accent-soft" : ""}`}>
      <div className="grid grid-cols-[28px_22px_minmax(0,1fr)_auto] items-start gap-2 px-1">
        <span className="pt-0.5 font-mono text-[0.8125rem] text-ink-2">{step.position}</span>
        <StepMarker isDone={isDone} isNext={isNext} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className={`font-semibold leading-snug ${isDone ? "text-ink-2" : ""}`}>
            {step.title}
            {isNext ? <span className="ml-2 font-mono text-xs font-normal text-accent">następny</span> : null}
          </span>
          {details ? <span className="text-[0.875rem] text-ink-2">{details}</span> : null}
          {step.lesson ? (
            <Link href={`/teacher/lessons/${step.lesson.id}`} className="text-[0.875rem] text-accent">
              Lekcja {formatDayMonth(step.lesson.lessonDate)}
              {step.lesson.title ? ` · ${step.lesson.title}` : ""}
            </Link>
          ) : null}
        </div>
        <form action={setProgramStepDone.bind(null, step.id, studentId, !isDone)}>
          <button type="submit" className="min-h-9 cursor-pointer rounded-md px-2.5 text-[0.875rem] font-semibold text-accent hover:bg-sunken">
            {isDone ? "Cofnij" : "Zrobione"}
          </button>
        </form>
      </div>
      <details className="pl-[60px]">
        <summary className="cursor-pointer text-[0.8125rem] text-ink-2">Edytuj</summary>
        <ProgramStepForm
          idPrefix={`step-${step.id}`}
          action={updateProgramStep.bind(null, step.id, studentId)}
          lessons={lessons}
          values={{ title: step.title, grammar: step.grammar, theme: step.theme, output: step.output, notes: step.notes, lessonId: step.lesson?.id ?? null }}
          submitLabel="Zapisz krok"
        />
      </details>
    </li>
  );
}

function StepMarker({ isDone, isNext }: { isDone: boolean; isNext: boolean }) {
  if (isDone) return <Check size={18} className="text-ok" aria-label="zrobione" />;
  if (isNext) return <CircleArrowRight size={18} className="text-accent" aria-label="następny" />;
  return <Circle size={14} className="mt-0.5 text-line-strong" aria-label="do zrobienia" />;
}
