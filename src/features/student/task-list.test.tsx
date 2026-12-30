// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TaskList, type Task } from "./task-list";

const toggleTask = vi.fn();
vi.mock("@/features/practice/actions", () => ({ toggleTask: (...args: unknown[]) => toggleTask(...args) }));
vi.mock("@/features/practice/task-answer-actions", () => ({ submitTaskAnswer: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const task: Task = {
  id: "t1",
  lessonId: "l1",
  text: "Zrób ćwiczenie https://example.com/zadanie, potem sprawdź",
  game: null,
  isDone: false,
  answer: null,
};

let container: HTMLDivElement;
let root: Root;

async function render(token: string) {
  await act(async () => root.render(<TaskList token={token} tasks={[task]} />));
}

const checkbox = () => container.querySelector<HTMLInputElement>("input[type=checkbox]")!;

beforeEach(() => {
  toggleTask.mockReset();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("TaskList link and checkbox", () => {
  it("keeps every link outside any button or checkbox role", async () => {
    await render("student-token");
    const links = [...container.querySelectorAll("a")];
    expect(links).toHaveLength(1);
    for (const link of links) expect(link.closest("button, [role=checkbox], [aria-checked]")).toBeNull();
  });

  it("names the checkbox from its label", async () => {
    await render("student-token");
    expect(checkbox().closest("label")?.textContent).toContain("Zrób ćwiczenie");
  });

  it("toggles a real student's task through toggleTask", async () => {
    await render("student-token");
    await act(async () => checkbox().click());
    expect(toggleTask).toHaveBeenCalledWith("student-token", "t1", true);
  });

  it("toggles the demo locally without calling toggleTask", async () => {
    await render("demo");
    await act(async () => checkbox().click());
    expect(toggleTask).not.toHaveBeenCalled();
    expect(checkbox().checked).toBe(true);
  });

  it("does not toggle when the link is clicked", async () => {
    await render("student-token");
    const link = container.querySelector("a")!;
    link.addEventListener("click", (event) => event.preventDefault());
    await act(async () => link.click());
    expect(toggleTask).not.toHaveBeenCalled();
    expect(checkbox().checked).toBe(false);
  });
});
