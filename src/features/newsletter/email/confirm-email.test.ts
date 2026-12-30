import { describe, expect, it } from "vitest";
import { confirmEmail } from "./confirm-email";
import { esc, inlineHtml, inlineText, splitParagraphs } from "./escape";
import { withUtm } from "./layout";
import { listUnsubscribeHeaders } from "./links";

const TOKEN = "6f1c1f0e-1111-4222-8333-944444444444";

describe("escaping", () => {
  it("escapes HTML and keeps only **bold**", () => {
    expect(esc(`<a href="x">'&`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;");
    expect(inlineHtml("**I agree** <b>")).toBe("<strong>I agree</strong> &lt;b&gt;");
    expect(inlineText("Mów **I agree**.")).toBe("Mów I agree.");
  });

  it("splits a textarea on blank lines and joins wrapped lines", () => {
    expect(splitParagraphs("Pierwszy\nciąg dalszy\n\n\n  Drugi  \n")).toEqual(["Pierwszy ciąg dalszy", "Drugi"]);
  });
});

describe("links", () => {
  it("adds the newsletter campaign to a site link", () => {
    expect(withUtm("https://example.com/test-poziomu?x=1", "2026-11-02")).toBe(
      "https://example.com/test-poziomu?x=1&utm_source=newsletter&utm_medium=email&utm_campaign=2026-11-02",
    );
  });

  it("builds the one-click unsubscribe headers", () => {
    expect(listUnsubscribeHeaders("https://example.com", TOKEN)).toEqual({
      "List-Unsubscribe": `<https://example.com/api/wypisz/${TOKEN}>, <mailto:p.romanczuk@gmail.com?subject=wypisz>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });
});

describe("confirmEmail", () => {
  it("carries the confirm link in both versions", () => {
    const mail = confirmEmail("https://example.com", TOKEN);
    expect(mail.subject).toContain("Potwierdź");
    expect(mail.html).toContain(`href="https://example.com/potwierdz/${TOKEN}"`);
    expect(mail.text).toContain(`https://example.com/potwierdz/${TOKEN}`);
    expect(mail.html).not.toContain("<script");
  });
});
