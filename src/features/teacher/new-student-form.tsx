"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { StartLevelField } from "@/features/levels/level-fields";
import { createStudent, type StudentFormState } from "@/features/students/actions";

const initialState: StudentFormState = { error: null };

export function NewStudentForm() {
  const [state, formAction, isPending] = useActionState(createStudent, initialState);
  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-5">
      <h2 className="font-display text-xl font-bold">Nowy uczeń</h2>
      <div className="flex flex-wrap gap-3">
        <div className="flex-[2_1_200px]">
          <Field id="firstName" name="firstName" label="Imię (bez nazwiska)" required maxLength={40} />
        </div>
        <div className="flex-[1_1_120px]">
          <Field id="grade" name="grade" label="Klasa" placeholder="kl. 7" maxLength={20} />
        </div>
        <div className="flex-[1_1_120px]">
          <StartLevelField />
        </div>
      </div>
      {state.error ? (
        <p role="alert" className="text-sm font-medium text-bad">
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={isPending} className={buttonClass("primary", "panel", "self-start")}>
        <Plus size={18} aria-hidden />
        Dodaj ucznia
      </button>
    </form>
  );
}
