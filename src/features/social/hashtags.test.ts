import { describe, expect, it } from "vitest";
import { pickHashtags, type HashtagRow } from "./hashtags";

const row = (tag: string, layer: string, extra: Partial<HashtagRow> = {}): HashtagRow => ({ tag, layer, series: null, keywords: [], ...extra });
const ACTIVE = [
  row("#angielskizpiotrem", "marka"),
  row("#egzaminosmoklasisty", "seria", { series: "egzaminy" }),
  row("#angielskiwpracy", "seria", { series: "praca" }),
  row("#presentperfect", "temat", { keywords: ["present perfect", "since"] }),
  row("#falsefriends", "temat", { keywords: ["false friend", "actually"] }),
  row("#naukaangielskiego", "ogolny"),
  row("#angielski", "ogolny"),
  row("#angielskionline", "ogolny"),
];

describe("layered hashtag pick", () => {
  it("takes brand, series, matching topic, then general tags up to the limit", () => {
    const tags = pickHashtags({ series: "egzaminy", texts: ["Since czy for na E8"] }, ACTIVE, 5);
    expect(tags.slice(0, 3)).toEqual(["#angielskizpiotrem", "#egzaminosmoklasisty", "#presentperfect"]);
    expect(tags).toHaveLength(5);
    expect(tags).not.toContain("#angielskiwpracy");
    expect(tags).not.toContain("#falsefriends");
  });

  it("is stable for the same post and respects a smaller limit", () => {
    const post = { series: "praca", texts: ["Actually ≠ aktualnie"] };
    expect(pickHashtags(post, ACTIVE, 4)).toEqual(pickHashtags(post, ACTIVE, 4));
    expect(pickHashtags(post, ACTIVE, 4).slice(0, 3)).toEqual(["#angielskizpiotrem", "#angielskiwpracy", "#falsefriends"]);
  });

  it("returns only what is active, without duplicates", () => {
    expect(pickHashtags({ series: null, texts: ["x"] }, [row("#a", "marka"), row("#a", "ogolny")], 5)).toEqual(["#a"]);
    expect(pickHashtags({ series: null, texts: ["x"] }, [], 5)).toEqual([]);
  });
});
