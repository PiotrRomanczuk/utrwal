import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { demoBrief, demoLesson } from "./fixtures";
import { emptyChecks } from "./report";
import { commandReview, verdictIssues } from "./review-hook";

const dirs: string[] = [];
const tempDir = () => {
  const dir = mkdtempSync(path.join(tmpdir(), "prepare-review-"));
  dirs.push(dir);
  return dir;
};
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const verdict = { pass: false, scores: { plan: 3 }, issues: [{ path: "planMd", problem: "za długa rozgrzewka", fix: "skróć do 5 min" }] };

describe("commandReview", () => {
  it("writes review-input.json, runs the command with DIR and reads verdict.json", async () => {
    const dir = tempDir();
    const command = `test -f "$DIR/review-input.json" && printf '%s' '${JSON.stringify(verdict)}' > "$DIR/verdict.json"`;
    const review = commandReview(dir, command, () => {});
    const result = await review(demoBrief(), demoLesson(), emptyChecks("test"));
    expect(result).toEqual({ pass: false, issues: ["planMd: za długa rozgrzewka → skróć do 5 min"] });
    expect(JSON.parse(readFileSync(path.join(dir, "review-input.json"), "utf8"))).toMatchObject({ round: 1, lesson: { title: demoLesson().title } });
  });

  it("throws on a failing command or an invalid verdict", async () => {
    const dir = tempDir();
    await expect(commandReview(dir, "exit 3", () => {})(demoBrief(), demoLesson(), emptyChecks("x"))).rejects.toThrow("kodem 3");
    await expect(commandReview(dir, `echo '{"pass":"yes"}' > "$DIR/verdict.json"`, () => {})(demoBrief(), demoLesson(), emptyChecks("x"))).rejects.toThrow("zły verdict.json");
  });
});

describe("verdictIssues", () => {
  it("formats path, problem and fix", () => {
    expect(verdictIssues(verdict)).toEqual(["planMd: za długa rozgrzewka → skróć do 5 min"]);
  });
});
