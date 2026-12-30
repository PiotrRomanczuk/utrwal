import { describe, expect, it } from "vitest";
import { describeReview, REVIEW_BATCH, reviewBatchSize, reviewMinutes } from "./sizing";

describe("review sizing", () => {
  it("caps the batch at what the four stages can ask", () => {
    expect(REVIEW_BATCH).toBe(19);
    expect(reviewBatchSize(85)).toBe(19);
    expect(reviewBatchSize(7)).toBe(7);
    expect(reviewBatchSize(0)).toBe(0);
  });

  it("estimates whole minutes from the batch, at least one", () => {
    expect(reviewMinutes(19)).toBe(5);
    expect(reviewMinutes(7)).toBe(2);
    expect(reviewMinutes(1)).toBe(1);
    expect(reviewMinutes(0)).toBe(1);
  });

  it("tells the student the batch is a slice of a longer queue", () => {
    expect(describeReview(85)).toEqual({ batch: 19, minutes: 5, headline: "słówek na dziś", detail: "z 85 słówek do powtórki · ok. 5 min" });
  });

  it("keeps the simple wording when everything due fits", () => {
    expect(describeReview(7)).toEqual({ batch: 7, minutes: 2, headline: "słówek do powtórki", detail: "powtórka ok. 2 min" });
    expect(describeReview(1).headline).toBe("słówko do powtórki");
  });
});
