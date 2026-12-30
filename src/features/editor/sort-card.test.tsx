// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { exerciseInput } from "@/features/lessons/lesson-schema";
import { emptyExercise, toLessonDraft, type EditorDraft, type ExerciseRow } from "./draft";
import { SortCard } from "./sort-card";

let latest: ExerciseRow[] = [];
function Host({ onRows }: { onRows: (rows: ExerciseRow[]) => void }) {
  const [rows, setRows] = useState([{ ...emptyExercise("sort", "Countable?"), prompt: "ticket" }]);
  useEffect(() => onRows(rows), [rows, onRows]);
  return <SortCard rows={rows} onChange={setRows} />;
}
const keep = (rows: ExerciseRow[]) => {
  latest = rows;
};
const rename = (label: string, value: string) => {
  const input = screen.getByLabelText<HTMLInputElement>(label);
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
};
afterEach(cleanup);

describe("SortCard", () => {
  it("builds a board the lesson accepts: tiles follow a renamed group, and two groups never share a name", () => {
    render(<Host onRows={keep} />);
    fireEvent.click(screen.getByRole("button", { name: "kafelek" }));
    fireEvent.change(screen.getByLabelText("Kafelek 2"), { target: { value: "luggage" } });
    fireEvent.change(screen.getAllByLabelText("Grupa")[1], { target: { value: "1" } });
    rename("Grupa 2", "Uncountable");
    rename("Grupa 1", "Uncountable");
    expect(latest[0].options).toEqual(["Grupa 1", "Uncountable"]);
    rename("Grupa 1", "Countable");
    expect(latest.map((row) => [row.prompt, row.answers[0], row.options])).toEqual([
      ["ticket", "Countable", ["Countable", "Uncountable"]],
      ["luggage", "Uncountable", ["Countable", "Uncountable"]],
    ]);
    const draft: EditorDraft = { lessonDate: "2026-12-30", title: "", notesMd: "", teacherNotesMd: "", planMd: "", rationaleMd: "", corrections: [], items: [], exercises: latest, tasks: [] };
    for (const exercise of toLessonDraft(draft).exercises) expect(exerciseInput.safeParse(exercise).success).toBe(true);
  });

  it("gives the tiles of a removed group to the first one", () => {
    render(<Host onRows={keep} />);
    fireEvent.click(screen.getByRole("button", { name: "grupa" }));
    fireEvent.change(screen.getAllByLabelText("Grupa")[0], { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Usuń grupę 3" }));
    expect(latest[0].answers).toEqual(["Grupa 1"]);
  });
});
