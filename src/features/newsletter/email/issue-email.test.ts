import { describe, expect, it } from "vitest";
import type { IssueContent } from "../content";
import { issueEmail } from "./issue-email";

const TOKEN = "6f1c1f0e-1111-4222-8333-944444444444";
const block = (en: string) => ({
  words: [
    { en, pl: "ser & masło", example: `${en} <b>x</b>` },
    { en: "two", pl: "dwa", example: "Two." },
    { en: "three", pl: "trzy", example: "Three." },
  ],
  quiz: { question: `Co znaczy „${en}”?`, options: ["dwa", "ser & masło", "trzy"], answerIndex: 1 },
});
const content: IssueContent = {
  mistake: { key: "agree", wrong: "I'm agree.", right: "I agree.", paragraphs: ["„Agree” to czasownik, mówisz **I agree**.", "<script>alert(1)</script>"] },
  levels: { A2: block("cheese"), B1: block("aisle") },
};
const issue = { week: "2026-10-26", subject: "„I'm agree” brzmi logicznie", preheader: "I właśnie dlatego…", content };

describe("issueEmail", () => {
  it("gives each subscriber the block of their level and their own unsubscribe link", () => {
    const mail = issueEmail(issue, "B1", "https://example.com", TOKEN);
    expect(mail.subject).toBe(issue.subject);
    expect(mail.html).toContain("3 słówka na poziom B1");
    expect(mail.html).toContain("aisle");
    expect(mail.html).not.toContain("cheese");
    expect(mail.html).toContain(`href="https://example.com/wypisz/${TOKEN}"`);
    expect(mail.text).toContain(`Wypisz się: https://example.com/wypisz/${TOKEN}`);
    expect(mail.html).not.toContain("Zrób test poziomu");
  });

  it("falls back to A2 and suggests the test when there is no level", () => {
    const mail = issueEmail(issue, null, "https://example.com", TOKEN);
    expect(mail.html).toContain("3 słówka na poziom A2");
    expect(mail.text).toContain("utm_source=newsletter&utm_medium=email&utm_campaign=2026-10-26");
    expect(mail.text).toContain("Zrób test poziomu");
  });

  it("escapes stored text in HTML, keeps **bold**, and writes a clean plain version", () => {
    const mail = issueEmail(issue, "A2", "https://example.com", TOKEN);
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain("<strong>I agree</strong>");
    expect(mail.html).toContain("ser &amp; masło");
    expect(mail.text).toContain("mówisz I agree.");
    expect(mail.text).toContain("Odpowiedź z quizu: b) ser & masło");
    expect(mail.text).toContain("ŚCIĄGA TYGODNIA · 01.11.2026");
  });
});
