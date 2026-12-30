import { describe, expect, it } from "vitest";
import { campaignFromReferer } from "./campaign";

describe("campaignFromReferer", () => {
  it("reads the bio link tags, lower-cased", () => {
    expect(campaignFromReferer("https://angielskizpiotrem.online/test-poziomu?utm_source=Instagram&utm_medium=social&utm_campaign=bio")).toEqual({
      utmSource: "instagram",
      utmMedium: "social",
      utmCampaign: "bio",
    });
  });

  it("gives nulls without a referer, without tags or for a broken URL", () => {
    const none = { utmSource: null, utmMedium: null, utmCampaign: null };
    expect(campaignFromReferer(null)).toEqual(none);
    expect(campaignFromReferer("https://angielskizpiotrem.online/")).toEqual(none);
    expect(campaignFromReferer("not a url")).toEqual(none);
  });

  it("drops a tag with odd characters instead of storing it", () => {
    expect(campaignFromReferer("https://x.pl/?utm_source=<script>&utm_medium=social").utmSource).toBeNull();
  });
});
