import { isGameSlug, type GameSlug } from "@/features/games/catalog";
import type { ExerciseInput, ItemInput, LessonDraft, LessonImport } from "@/features/lessons/lesson-schema";

// The editor works on plain strings and gives every row a stable React key;
// blank rows are dropped when the draft is turned into a save payload.

export type ItemRow = { key: string; id?: string; kind: ItemInput["kind"]; en: string; pl: string; example: string; ipa: string; past: string; pastParticiple: string };
export type ExerciseRow = { key: string; id?: string; type: ExerciseInput["type"]; prompt: string; answers: string[]; explanation: string; context: string; options: string[] };
export type TextRow = { key: string; id?: string; text: string };
export type TaskRow = TextRow & { game: GameSlug | null };

export type EditorDraft = {
  lessonDate: string;
  title: string;
  notesMd: string;
  teacherNotesMd: string;
  planMd: string;
  rationaleMd: string;
  corrections: TextRow[];
  items: ItemRow[];
  exercises: ExerciseRow[];
  tasks: TaskRow[];
};

let counter = 0;
export function newKey(): string {
  counter += 1;
  return `new-${counter}`;
}

export const emptyItem = (kind: ItemRow["kind"]): ItemRow => ({ key: newKey(), kind, en: "", pl: "", example: "", ipa: "", past: "", pastParticiple: "" });
export const emptyExercise = (type: ExerciseRow["type"], context = ""): ExerciseRow => ({
  key: newKey(),
  type,
  prompt: "",
  answers: type === "order" ? ["", "", ""] : [type === "tfni" ? "T" : type === "mc" ? "A" : type === "sort" ? "Grupa 1" : ""],
  explanation: "",
  context,
  options: type === "mc" ? ["", "", "", ""] : type === "sort" ? ["Grupa 1", "Grupa 2"] : [],
});
export const emptyText = (): TextRow => ({ key: newKey(), text: "" });
export const emptyTask = (): TaskRow => ({ key: newKey(), text: "", game: null });

type ServerItem = { id: string; kind: ItemRow["kind"]; en: string; pl: string; example: string | null; ipa: string | null; past: string | null; pastParticiple: string | null };
type ServerLesson = {
  lesson: { lessonDate: string; title: string; notesMd: string; teacherNotesMd: string; planMd: string; rationaleMd: string; corrections: string[] };
  items: ServerItem[];
  exercises: Array<{ id: string; type: ExerciseRow["type"]; prompt: string; answers: string[]; explanation: string; context: string | null; options?: string[] | null }>;
  tasks: Array<{ id: string; text: string; game: string | null }>;
};

export function toEditorDraft({ lesson, items, exercises, tasks }: ServerLesson): EditorDraft {
  return {
    lessonDate: lesson.lessonDate,
    title: lesson.title,
    notesMd: lesson.notesMd,
    teacherNotesMd: lesson.teacherNotesMd,
    planMd: lesson.planMd,
    rationaleMd: lesson.rationaleMd,
    corrections: lesson.corrections.map((text) => ({ key: newKey(), text })),
    items: items.map((item) => ({
      key: item.id,
      id: item.id,
      kind: item.kind,
      en: item.en,
      pl: item.pl,
      example: item.example ?? "",
      ipa: item.ipa ?? "",
      past: item.past ?? "",
      pastParticiple: item.pastParticiple ?? "",
    })),
    exercises: exercises.map((exercise) => ({ ...exercise, context: exercise.context ?? "", options: exercise.options ?? [], key: exercise.id })),
    tasks: tasks.map((task) => ({ key: task.id, id: task.id, text: task.text, game: asGame(task.game) })),
  };
}

const filled = (text: string) => text.trim() !== "";
const asGame = (value: string | null): GameSlug | null => (value && isGameSlug(value) ? value : null);

export function toLessonDraft(draft: EditorDraft): LessonDraft {
  return {
    lessonDate: draft.lessonDate,
    title: draft.title,
    notesMd: draft.notesMd,
    teacherNotesMd: draft.teacherNotesMd,
    planMd: draft.planMd,
    rationaleMd: draft.rationaleMd,
    corrections: draft.corrections.map((row) => row.text).filter(filled),
    items: draft.items
      .filter((row) => filled(row.en) && filled(row.pl))
      .map((row) => ({
        id: row.id,
        kind: row.kind,
        en: row.en,
        pl: row.pl,
        example: row.example || null,
        ipa: row.ipa || null,
        past: row.past || null,
        pastParticiple: row.pastParticiple || null,
      })),
    exercises: draft.exercises
      .map((row) => ({
        id: row.id,
        type: row.type,
        prompt: row.prompt,
        explanation: row.explanation,
        answers: row.answers.filter(filled),
        context: row.context || null,
        options: row.type === "mc" ? row.options : row.type === "sort" ? row.options.filter(filled) : undefined,
      }))
      .filter((exercise) => filled(exercise.prompt) && exercise.answers.length > 0),
    tasks: draft.tasks.filter((row) => filled(row.text)).map(({ id, text, game }) => ({ id, text, game })),
  };
}

/** Pasted JSON only fills what is still empty; it never overwrites the teacher's edits. */
export function mergeImport(draft: EditorDraft, payload: LessonImport): EditorDraft {
  const hasItems = draft.items.some((row) => filled(row.en));
  const hasExercises = draft.exercises.some((row) => filled(row.prompt));
  const hasTasks = draft.tasks.some((row) => filled(row.text));
  const hasCorrections = draft.corrections.some((row) => filled(row.text));
  return {
    ...draft,
    title: draft.title || payload.title,
    notesMd: draft.notesMd || payload.notesMd,
    teacherNotesMd: draft.teacherNotesMd || payload.teacherNotesMd,
    planMd: draft.planMd || payload.planMd,
    rationaleMd: draft.rationaleMd || payload.rationaleMd,
    corrections: hasCorrections ? draft.corrections : payload.corrections.map((text) => ({ key: newKey(), text })),
    items: hasItems
      ? draft.items
      : payload.items.map((item) => ({ ...emptyItem(item.kind), en: item.en, pl: item.pl, example: item.example ?? "", ipa: item.ipa ?? "", past: item.past ?? "", pastParticiple: item.pastParticiple ?? "" })),
    exercises: hasExercises ? draft.exercises : payload.exercises.map((exercise) => ({ ...emptyExercise(exercise.type), ...exercise, id: undefined, context: exercise.context ?? "", options: exercise.options ?? [] })),
    tasks: hasTasks ? draft.tasks : payload.tasks.map((task) => (typeof task === "string" ? { ...emptyTask(), text: task } : { ...emptyTask(), text: task.text, game: task.game })),
  };
}
