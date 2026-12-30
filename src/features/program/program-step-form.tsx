"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select-field";
import { formatDayMonth } from "@/lib/dates";
import type { StepFormState } from "./actions";

type StepValues = { title: string; grammar: string; theme: string; output: string; notes: string; lessonId: string | null };
type LessonOption = { id: string; lessonDate: string; title: string };
type Props = {
  idPrefix: string;
  action: (state: StepFormState, formData: FormData) => Promise<StepFormState>;
  lessons: LessonOption[];
  values?: StepValues;
  submitLabel: string;
};

const initialState: StepFormState = { error: null, savedAt: null };

/** Add or edit one programme step; a successful add clears the form. */
export function ProgramStepForm({ idPrefix, action, lessons, values, submitLabel }: Props) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const lessonOptions = [{ value: "", label: "—" }, ...lessons.map((lesson) => ({ value: lesson.id, label: `${formatDayMonth(lesson.lessonDate)} · ${lesson.title || "bez tytułu"}` }))];
  return (
    <form action={formAction} className="flex flex-col gap-3 pt-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={`${idPrefix}-title`} name="title" label="Tytuł kroku" defaultValue={values?.title} required maxLength={160} />
        <Field id={`${idPrefix}-grammar`} name="grammar" label="Gramatyka" defaultValue={values?.grammar} maxLength={200} />
        <Field id={`${idPrefix}-theme`} name="theme" label="Temat" defaultValue={values?.theme} maxLength={200} />
        <Field id={`${idPrefix}-output`} name="output" label="Uczeń potrafi (wynik)" defaultValue={values?.output} maxLength={300} />
        <Field id={`${idPrefix}-notes`} name="notes" label="Uwagi" defaultValue={values?.notes} maxLength={2000} />
        <SelectField id={`${idPrefix}-lesson`} name="lessonId" label="Lekcja" options={lessonOptions} defaultValue={values?.lessonId ?? ""} />
      </div>
      {state.error ? (
        <p role="alert" className="text-sm font-medium text-bad">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={isPending} className={buttonClass("secondary", "panel", "self-start")}>
        {isPending ? "Zapisuję…" : submitLabel}
      </button>
    </form>
  );
}
