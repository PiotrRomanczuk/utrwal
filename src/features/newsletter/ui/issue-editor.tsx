"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { Field, inputClass, labelClass } from "@/components/ui/field";
import { saveIssue, type IssueActionState } from "../actions";

type Props = { issueId: string; subject: string; preheader: string; wrong: string; right: string; paragraphs: string[] };

const initialState: IssueActionState = { message: null, isError: false };

/** Texts of a draft. Paragraphs are separated by an empty line; **bold** marks the correct form. */
export function IssueEditor({ issueId, subject, preheader, wrong, right, paragraphs }: Props) {
  const [state, formAction, isPending] = useActionState(saveIssue.bind(null, issueId), initialState);
  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg border-[1.5px] border-line bg-surface p-4">
      <Field id="issue-subject" name="subject" label="Temat maila" defaultValue={subject} required maxLength={120} />
      <Field id="issue-preheader" name="preheader" label="Zajawka (widać ją w skrzynce obok tematu)" defaultValue={preheader} required maxLength={200} />
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="issue-wrong" name="wrong" label="Źle" defaultValue={wrong} required />
        <Field id="issue-right" name="right" label="Dobrze" defaultValue={right} required />
      </div>
      <label htmlFor="issue-paragraphs" className={labelClass}>
        Tekst (akapity oddziel pustą linią, **pogrubienie**)
        <textarea id="issue-paragraphs" name="paragraphs" rows={10} defaultValue={paragraphs.join("\n\n")} required className={`${inputClass} py-2 font-normal leading-relaxed`} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={isPending} className={buttonClass("primary")}>
          {isPending ? "Zapisuję…" : "Zapisz"}
        </button>
        {state.message ? (
          <span role={state.isError ? "alert" : "status"} className={`text-small ${state.isError ? "text-bad" : "text-ink-2"}`}>
            {state.message}
          </span>
        ) : null}
      </div>
    </form>
  );
}
