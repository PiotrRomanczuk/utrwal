import { describe, expect, it } from "vitest";
import { lessonDraft, lessonImport } from "@/features/lessons/lesson-schema";
import { emptyExercise, emptyItem, emptyTask, emptyText, mergeImport, toLessonDraft, type EditorDraft } from "./draft";

const blank: EditorDraft = {
  lessonDate: "2026-10-07",
  title: "",
  notesMd: "",
  teacherNotesMd: "",
  planMd: "",
  rationaleMd: "",
  corrections: [],
  items: [],
  exercises: [],
  tasks: [],
};

describe("editor draft", () => {
  it("drops blank rows and blank answer variants before saving", () => {
    const draft: EditorDraft = {
      ...blank,
      items: [{ ...emptyItem("word"), en: "batch", pl: "partia" }, emptyItem("word")],
      exercises: [{ ...emptyExercise("gap"), prompt: "If it ___", answers: ["rains", " "] }, emptyExercise("fix")],
      tasks: [{ ...emptyTask(), text: "Naucz się idiomów" }, { ...emptyTask(), text: "Zagraj w fiszki", game: "fiszki" }, emptyTask()],
      corrections: [emptyText()],
    };
    const payload = toLessonDraft(draft);
    expect(payload.items).toHaveLength(1);
    expect(payload.exercises).toEqual([expect.objectContaining({ prompt: "If it ___", answers: ["rains"] })]);
    expect(payload.tasks).toEqual([
      { id: undefined, text: "Naucz się idiomów", game: null },
      { id: undefined, text: "Zagraj w fiszki", game: "fiszki" },
    ]);
    expect(payload.corrections).toEqual([]);
    expect(lessonDraft.safeParse(payload).success).toBe(true);
  });

  it("saves the four options of an A–D question and leaves options out of other types", () => {
    const question = { ...emptyExercise("mc", "THE MINE …"), prompt: "6.1. The narrator", answers: ["B"], options: ["a", "b", "c", "d"] };
    const payload = toLessonDraft({ ...blank, exercises: [question, { ...emptyExercise("gap"), prompt: "If it ___", answers: ["rains"] }] });
    expect(payload.exercises[0]).toMatchObject({ type: "mc", answers: ["B"], options: ["a", "b", "c", "d"], context: "THE MINE …" });
    expect(payload.exercises[1].options).toBeUndefined();
    expect(lessonDraft.safeParse(payload).success).toBe(true);
  });

  it("fills only empty parts from pasted JSON", () => {
    const pasted = lessonImport.parse({
      lessonDate: "2026-10-07",
      title: "Z transkryptu",
      notesMd: "## Notatka",
      planMd: "## Plan (60 min)",
      items: [{ kind: "word", en: "edible", pl: "jadalny" }],
      tasks: ["Zadanie z transkryptu"],
    });
    const draft: EditorDraft = { ...blank, title: "Mój tytuł", tasks: [{ ...emptyTask(), text: "Moje zadanie" }] };
    const merged = mergeImport(draft, pasted);
    expect(merged.title).toBe("Mój tytuł");
    expect(merged.notesMd).toBe("## Notatka");
    expect(merged.planMd).toBe("## Plan (60 min)");
    expect(merged.items.map((item) => item.en)).toEqual(["edible"]);
    expect(merged.tasks.map((task) => task.text)).toEqual(["Moje zadanie"]);
  });

  it("keeps the game of an imported task and rejects unknown games", () => {
    const pasted = lessonImport.parse({ lessonDate: "2026-10-07", tasks: ["Przeczytaj tekst", { text: "Runda fiszek", game: "fiszki" }] });
    const merged = mergeImport(blank, pasted);
    expect(merged.tasks.map((task) => task.game)).toEqual([null, "fiszki"]);
    expect(lessonImport.safeParse({ lessonDate: "2026-10-07", tasks: [{ text: "x", game: "chess" }] }).success).toBe(false);
  });
});
