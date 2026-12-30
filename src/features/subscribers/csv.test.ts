import { describe, expect, it } from "vitest";
import { csvCell, subscribersCsv } from "./csv";

describe("csvCell", () => {
  it("quotes and doubles inner quotes", () => {
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(csvCell(null)).toBe('""');
  });

  it("defuses spreadsheet formulas", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvCell("@sum")).toBe(`"'@sum"`);
  });
});

describe("subscribersCsv", () => {
  it("writes a header and one row with the unsubscribe link", () => {
    const at = new Date("2026-10-27T10:00:00Z");
    const csv = subscribersCsv(
      [
        {
          email: "ola@example.pl",
          level: "A2",
          source: "placement",
          utmSource: "instagram",
          utmMedium: "social",
          utmCampaign: "bio",
          unsubscribeToken: "6f1c1f0e-1111-4222-8333-944444444444",
          consentAt: at,
          confirmedAt: null,
          createdAt: at,
        },
      ],
      "https://angielskizpiotrem.online",
    );
    const [header, row] = csv.trim().split("\r\n");
    expect(header).toBe("email,level,source,utm_source,utm_medium,utm_campaign,consent_at,confirmed_at,created_at,unsubscribe_url");
    expect(row).toContain('"ola@example.pl","A2","placement","instagram","social","bio"');
    expect(row).toContain('"https://angielskizpiotrem.online/wypisz/6f1c1f0e-1111-4222-8333-944444444444"');
  });
});
