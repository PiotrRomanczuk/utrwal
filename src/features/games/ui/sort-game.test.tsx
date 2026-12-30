// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recordAttempt } from "@/features/practice/actions";
import type { SortBoard } from "../logic/sort";
import { ENGLISH } from "../subjects/english";
import { SortGame } from "./sort-game";

vi.mock("@/features/practice/actions", () => ({ recordAttempt: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/events/actions", () => ({ trackStudentEvent: vi.fn(() => Promise.resolve()) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const boards: SortBoard[] = [
  { question: "Countable or uncountable?", groups: ["Countable", "Uncountable"], tiles: [{ id: "t1", text: "ticket", group: 0, explanation: "" }, { id: "t2", text: "luggage", group: 1, explanation: "Some luggage." }, { id: "t3", text: "money", group: 1, explanation: "" }] },
  { question: "Where?", groups: ["Hotel", "Beach", "Station"], tiles: [{ id: "t4", text: "platform", group: 2, explanation: "" }] },
];

beforeEach(() => {
  vi.mocked(recordAttempt).mockClear();
  render(<SortGame subject={ENGLISH} boards={boards} ctx={{ token: "t", game: "sortowanie" }} exitHref="/x" summary={{ title: "Koniec", pickerHref: "/p", backHref: "/b", backLabel: "Wróć" }} />);
});
afterEach(cleanup);

const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const tray = () => within(screen.getByTestId("sort-tray")).getAllByRole("button").map((tile) => tile.textContent);
const picked = () => within(screen.getByTestId("sort-tray")).getByRole("button", { pressed: true }).textContent;
const group = (name: string) => screen.getByRole("button", { name }).closest("section")!;

describe("SortGame", () => {
  it("is played with numbers alone, from the first tile to the summary", () => {
    for (const key of ["1", "2", "2"]) press(key);
    expect(screen.getByRole("status").textContent).toContain("Od razu we właściwej grupie: 3 z 3.");
    press("Enter");
    fireEvent.click(screen.getByRole("button", { name: "Dalej" }));
    expect(screen.getByText("Where?")).toBeTruthy();
    press("3");
    fireEvent.click(screen.getByRole("button", { name: "Dalej" }));
    expect(screen.getByText("4 dobrze")).toBeTruthy();
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledTimes(4);
  });

  it("moves a wrong tile to its own group, says why and saves the chosen group", () => {
    fireEvent.click(screen.getByRole("button", { name: "luggage" }));
    fireEvent.click(screen.getByRole("button", { name: "Countable" }));
    expect(within(group("Uncountable")).getByText("luggage")).toBeTruthy();
    expect(within(group("Countable")).queryByText("luggage")).toBeNull();
    expect(screen.getByText(/Some luggage/)).toBeTruthy();
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledWith("t", expect.objectContaining({ exerciseId: "t2", isCorrect: false, answer: "Countable" }));
    expect(tray()).toEqual(["ticket", "money"]);
  });

  it("walks between tiles with arrows and keeps focus in the tray after a tile is put away", () => {
    press("ArrowRight");
    expect(picked()).toBe("luggage");
    press("ArrowLeft");
    press("ArrowLeft");
    expect(picked()).toBe("money");
    expect(document.activeElement?.textContent).toBe("money");
    press("2");
    expect(document.activeElement?.textContent).toBe("ticket");
  });

  it("ignores numbers without a group", () => {
    press("3");
    expect(vi.mocked(recordAttempt)).not.toHaveBeenCalled();
  });

  it("counts Nie wiem as a mistake and shows where the tile belongs", () => {
    fireEvent.click(screen.getByRole("button", { name: "Nie wiem" }));
    expect(within(group("Countable")).getByText("ticket")).toBeTruthy();
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledWith("t", expect.objectContaining({ exerciseId: "t1", isCorrect: false, answer: "—" }));
  });

  it("takes a tile dropped on a group, and gives it back when dropped outside", () => {
    const drop = (target: Element | null) => {
      document.elementFromPoint = () => target;
      const tile = screen.getByRole("button", { name: "money" });
      fireEvent.pointerDown(tile, { button: 0, isPrimary: true, pointerId: 1, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(window, { pointerId: 1, clientX: 40, clientY: 90 });
      fireEvent.pointerUp(window, { pointerId: 1, clientX: 40, clientY: 90 });
    };
    drop(null);
    expect(tray()).toContain("money");
    drop(group("Uncountable"));
    expect(within(group("Uncountable")).getByText("money")).toBeTruthy();
    expect(vi.mocked(recordAttempt)).toHaveBeenCalledTimes(1);
  });
});
