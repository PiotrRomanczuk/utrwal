"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select-field";
import { LevelFields } from "@/features/levels/level-fields";
import type { SkillLevel, Track } from "@/features/levels/levels";
import { WEEKDAYS_PL } from "@/features/program/program-schema";
import { updateStudent, type StudentFormState } from "@/features/students/actions";

type Student = {
  id: string;
  firstName: string;
  grade: string;
  track: Track;
  bannerText: string | null;
  bannerDate: string | null;
  nextLessonDate: string | null;
  lessonWeekday: number | null;
  lessonTime: string | null;
  examDate: string | null;
  hasDyslexia: boolean;
};

const initialState: StudentFormState = { error: null };
// Monday first, as in a Polish calendar; values follow Date#getDay (0 = Sunday).
const weekdayOptions = [{ value: "", label: "—" }, ...[1, 2, 3, 4, 5, 6, 0].map((day) => ({ value: String(day), label: WEEKDAYS_PL[day] }))];

function savedKey(student: Student, levels: SkillLevel[]): string {
  const selects = [student.track, student.lessonWeekday, student.lessonTime, ...levels.map((entry) => `${entry.skill}:${entry.level}`)];
  return selects.join("|");
}

export function StudentSettings({ student, levels }: { student: Student; levels: SkillLevel[] }) {
  const [state, formAction, isPending] = useActionState(updateStudent.bind(null, student.id), initialState);
  return (
    <details className="rounded-lg border border-line bg-surface px-5 py-4">
      <summary className="cursor-pointer font-semibold">Ustawienia ucznia</summary>
      {/* React resets a form after its action; re-keying on the saved values keeps selects showing what was stored. */}
      <form key={savedKey(student, levels)} action={formAction} className="mt-4 flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="set-firstName" name="firstName" label="Imię (bez nazwiska)" defaultValue={student.firstName} required maxLength={40} />
          <Field id="set-grade" name="grade" label="Klasa" defaultValue={student.grade} maxLength={20} />
        </div>
        <LevelFields track={student.track} levels={levels} />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field id="set-bannerText" name="bannerText" label="Pasek z ważną datą (tekst)" defaultValue={student.bannerText ?? ""} placeholder="Konkurs: piątek 9 października" maxLength={120} />
          <Field id="set-bannerDate" name="bannerDate" type="date" label="Data do odliczania" defaultValue={student.bannerDate ?? ""} />
          <Field id="set-nextLessonDate" name="nextLessonDate" type="date" label="Następna lekcja (jednorazowo)" defaultValue={student.nextLessonDate ?? ""} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SelectField id="set-lessonWeekday" name="lessonWeekday" label="Stały dzień lekcji" options={weekdayOptions} defaultValue={student.lessonWeekday === null ? "" : String(student.lessonWeekday)} />
          <Field id="set-lessonTime" name="lessonTime" type="time" label="Godzina lekcji" defaultValue={student.lessonTime ?? ""} />
        </div>
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <Field id="set-examDate" name="examDate" type="date" label="Data egzaminu (matura rozszerzona: włącza książkę)" defaultValue={student.examDate ?? ""} />
          <label className="flex min-h-11 items-center gap-2.5 text-[0.9375rem] sm:col-span-2">
            <input type="checkbox" name="hasDyslexia" defaultChecked={student.hasDyslexia} className="size-5 accent-accent" />
            Dysleksja: literówki uznawane jak w zasadach CKE (ocena „✓ ort.”)
          </label>
        </div>
        {state.error ? (
          <p role="alert" className="text-sm font-medium text-bad">
            {state.error}
          </p>
        ) : null}
        <button type="submit" disabled={isPending} className={buttonClass("secondary", "panel", "self-start")}>
          {isPending ? "Zapisuję…" : "Zapisz ustawienia"}
        </button>
      </form>
    </details>
  );
}
