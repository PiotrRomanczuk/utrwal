"use client";

import { useEffect, useState, useTransition, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { StatusBadge } from "@/components/ui/status-badge";
import { deleteLesson, saveLesson, setLessonPublished } from "@/features/lessons/actions";
import { mergeImport, toLessonDraft, type EditorDraft } from "./draft";
import { ExercisesSection } from "./exercises-section";
import { ItemsSection } from "./items-section";
import { JsonImport } from "./json-import";
import { PlanSection } from "./plan-section";
import { NoteSection, PrivateNoteSection, TextListSection } from "./sections";
import { TasksSection } from "./tasks-section";

const ANCHOR = "scroll-mt-28";

type Props = {
  lessonId: string;
  student: { id: string; firstName: string };
  isPublished: boolean;
  savedLabel: string;
  /** Student view for a published lesson, the teacher-only preview for a draft. */
  previewHref: string;
  initialDraft: EditorDraft;
  prepPanel: ReactNode;
};

export function LessonEditor({ lessonId, student, isPublished, savedLabel, previewHref, initialDraft, prepPanel }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(initialDraft);
  const [isDirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConfirmingDelete, setConfirmingDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Closing or reloading the tab with unsaved edits asks first (LN-4).
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older Safari and Chrome only ask when returnValue is set.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  function confirmLeave(event: MouseEvent) {
    if (isDirty && !window.confirm("Masz niezapisane zmiany. Wyjść bez zapisywania?")) event.preventDefault();
  }

  function patch(change: Partial<EditorDraft>) {
    setDraft((current) => ({ ...current, ...change }));
    setDirty(true);
  }

  /** Saves the whole lesson; `publish` also flips the published flag afterwards. */
  function save(publish?: boolean) {
    startTransition(async () => {
      const result = await saveLesson(lessonId, toLessonDraft(draft));
      if (!result.isSaved) {
        setError(result.error);
        return;
      }
      if (publish !== undefined) await setLessonPublished(lessonId, publish);
      setError(null);
      // The page re-keys the editor on the new save time, so rows pick up their database ids.
      router.refresh();
    });
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-surface px-3 py-2">
        <Link href={`/teacher/students/${student.id}`} onClick={confirmLeave} className="inline-flex min-h-11 items-center gap-1.5 px-2 font-medium">
          <ArrowLeft size={20} aria-hidden />
          {student.firstName}
        </Link>
        <StatusBadge status={isPublished ? "published" : "draft"} />
        <span role="status" className="font-mono text-xs text-ink-2">
          {isDirty ? "niezapisane zmiany" : savedLabel}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link href={previewHref} target="_blank" className={buttonClass("secondary", "panel")}>
            <Eye size={18} aria-hidden />
            {isPublished ? "Podgląd" : "Podgląd szkicu"}
          </Link>
          <button type="button" disabled={isPending || !isDirty} onClick={() => save()} className={buttonClass("secondary", "panel")}>
            {isPending ? "Zapisuję…" : "Zapisz"}
          </button>
          <button type="button" disabled={isPending} onClick={() => save(!isPublished)} className={buttonClass(isPublished ? "secondary" : "primary", "panel")}>
            {isPublished ? "Cofnij publikację" : "Opublikuj"}
          </button>
        </div>
        <nav aria-label="Sekcje lekcji" className="flex w-full gap-1 overflow-x-auto text-[0.875rem] [scrollbar-width:none]">
          {[
            ["plan", "Plan", ""],
            ["notatka", "Notatka", ""],
            ["slowa", "Słowa", draft.items.length],
            ["cwiczenia", "Ćwiczenia", draft.exercises.length],
            ["praca-domowa", "Praca domowa", draft.tasks.length],
            ["poprawki", "Poprawki", draft.corrections.length],
            ["prywatna", "Prywatna notatka", ""],
          ].map(([id, label, count]) => (
            <a key={id} href={`#${id}`} className="flex min-h-9 flex-none items-center gap-1.5 rounded-md px-2.5 text-ink-2 hover:bg-sunken hover:text-ink">
              {label}
              {count !== "" ? <span className="font-mono text-xs">{count}</span> : null}
            </a>
          ))}
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-[1080px] flex-col gap-9 px-5 pb-16 pt-7">
        {error ? (
          <p role="alert" className="rounded-md border-2 border-bad bg-bad-soft px-4 py-3 font-medium text-bad">
            Nie zapisano: {error}
          </p>
        ) : null}
        <section className="flex flex-wrap gap-3">
          <div className="flex-[0_1_180px]">
            <Field id="lesson-date" type="date" label="Data" value={draft.lessonDate} onChange={(event) => patch({ lessonDate: event.target.value })} className="font-mono" />
          </div>
          <div className="flex-[1_1_320px]">
            <Field id="lesson-title" label="Tytuł" value={draft.title} onChange={(event) => patch({ title: event.target.value })} className="text-[1.0625rem] !font-semibold" />
          </div>
        </section>
        <JsonImport onImport={(payload) => patch(mergeImport(draft, payload))} />
        {/* scroll-mt keeps a section heading clear of the sticky header when jumping from the section bar. */}
        <div id="plan" className={ANCHOR}>
          <PlanSection planMd={draft.planMd} rationaleMd={draft.rationaleMd} onChange={patch} prepPanel={prepPanel} />
        </div>
        <div id="notatka" className={ANCHOR}>
          <NoteSection value={draft.notesMd} onChange={(notesMd) => patch({ notesMd })} />
        </div>
        <div id="slowa" className={ANCHOR}>
          <ItemsSection rows={draft.items} onChange={(items) => patch({ items })} />
        </div>
        <div id="cwiczenia" className={ANCHOR}>
          <ExercisesSection rows={draft.exercises} onChange={(exercises) => patch({ exercises })} />
        </div>
        <div className="flex flex-wrap items-start gap-7">
          <div id="praca-domowa" className={`${ANCHOR} min-w-0 flex-[1_1_380px]`}>
            <TasksSection rows={draft.tasks} onChange={(tasks) => patch({ tasks })} />
          </div>
          <div id="poprawki" className={`${ANCHOR} min-w-0 flex-[1_1_380px]`}>
            <TextListSection title="Poprawki" rows={draft.corrections} addLabel="Dodaj poprawkę" placeholder="3.6 to **bacon**, nie ~~bread~~." onChange={(corrections) => patch({ corrections })} />
          </div>
        </div>
        <div id="prywatna" className={ANCHOR}>
          <PrivateNoteSection value={draft.teacherNotesMd} onChange={(teacherNotesMd) => patch({ teacherNotesMd })} />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-5">
          {isConfirmingDelete ? (
            <>
              <button type="button" onClick={() => startTransition(() => deleteLesson(lessonId, student.id))} className={buttonClass("danger", "panel")}>
                Tak, usuń lekcję razem z postępem ucznia
              </button>
              <button type="button" onClick={() => setConfirmingDelete(false)} className={buttonClass("text", "panel")}>
                Anuluj
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmingDelete(true)} className={buttonClass("danger", "panel")}>
              Usuń lekcję
            </button>
          )}
        </div>
      </main>
    </>
  );
}
