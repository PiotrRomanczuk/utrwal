// @vitest-environment happy-dom
import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Feedback } from "./feedback";
import { GameFrame } from "./game-frame";
import { InLang } from "./game-frame-parts";

afterEach(cleanup);

/** A game in miniature: the answer button mounts `Feedback` the way every game does. */
function Harness({ isCorrect, isClose }: { isCorrect: boolean; isClose?: boolean }) {
  const [isAnswered, setAnswered] = useState(false);
  return (
    <GameFrame results={[]} exitHref="/" segments={["current"]} position={1}>
      <button type="button" onClick={() => setAnswered(true)}>
        Odpowiedz
      </button>
      {isAnswered ? (
        <Feedback
          isCorrect={isCorrect}
          isClose={isClose}
          text={
            <>
              <InLang lang="en">never been to</InLang> — nigdy nie byłem
            </>
          }
          onNext={() => setAnswered(false)}
        />
      ) : null}
    </GameFrame>
  );
}

describe("Feedback", () => {
  it("has its live region in the DOM, empty, before any answer", () => {
    render(<Harness isCorrect />);
    const region = screen.getByRole("status");
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toBe("");
  });

  it.each([
    ["Dobrze.", { isCorrect: true }],
    ["Jeszcze nie.", { isCorrect: false }],
    ["Prawie.", { isCorrect: false, isClose: true }],
  ])("announces %s in the region that was there before the answer", (title, props) => {
    render(<Harness {...props} />);
    const before = screen.getByRole("status");
    fireEvent.click(screen.getByText("Odpowiedz"));
    const after = screen.getByRole("status");
    expect(after).toBe(before);
    expect(within(after).getByText(title)).toBeTruthy();
    expect(after.textContent).toContain("nigdy nie byłem");
  });

  it("describes the focused Dalej button by the result and the sentence", () => {
    render(<Harness isCorrect={false} />);
    fireEvent.click(screen.getByText("Odpowiedz"));
    const next = screen.getByRole("button", { name: "Dalej" });
    const described = (next.getAttribute("aria-describedby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(["Jeszcze nie.", "never been to — nigdy nie byłem"]);
    expect(document.activeElement).toBe(next);
  });

  it("marks the English words inside the Polish sentence with lang=en", () => {
    render(<Harness isCorrect />);
    fireEvent.click(screen.getByText("Odpowiedz"));
    const english = within(screen.getByRole("status")).getByText("never been to");
    expect(english.getAttribute("lang")).toBe("en");
  });

  it("empties the region again after Dalej, so the next answer is announced afresh", () => {
    render(<Harness isCorrect />);
    fireEvent.click(screen.getByText("Odpowiedz"));
    fireEvent.click(screen.getByRole("button", { name: "Dalej" }));
    expect(screen.getByRole("status").textContent).toBe("");
  });
});
