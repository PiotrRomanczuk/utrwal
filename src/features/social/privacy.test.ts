import { describe, expect, it } from "vitest";
import { postInput } from "./post-schema";
import { checkPrivacy } from "./privacy";

const post = (caption: string, extra: object = {}) =>
  postInput.parse({
    format: "carousel",
    topic: "feed – fed",
    slides: [
      { kind: "mistake", wrong: "I feeded the dog.", right: "I fed the dog.", note: "Feed to czasownik nieregularny." },
      { kind: "cta" },
    ],
    caption,
    hashtags: ["#angielski"],
    ...extra,
  });

describe("social privacy check", () => {
  it("passes a generic post", () => {
    expect(checkPrivacy(post("Częsty błąd: feeded zamiast fed."), ["Gosia", "Ola"])).toEqual({ errors: [], warnings: [] });
  });

  it("blocks a student's name, also inflected, and dates", () => {
    expect(checkPrivacy(post("Gosi pomyliło się feed."), ["Gosia"]).errors[0]).toMatch(/Imię ucznia/);
    expect(checkPrivacy(post("Gosią"), ["Gosia"]).errors).toHaveLength(1);
    expect(checkPrivacy(post("Zapytaj Oli o to."), ["Ola"]).errors).toHaveLength(1);
    expect(checkPrivacy(post("Lekcja 9.10: feed."), []).errors[0]).toMatch(/Data/);
  });

  it("does not flag a name inside another word", () => {
    expect(checkPrivacy(post("Kolano i pole."), ["Ola"]).errors).toEqual([]);
    expect(checkPrivacy(post("The house was decorated with old photos."), ["Ola"]).errors).toEqual([]);
    expect(checkPrivacy(post("Powiedz Oli, że Olę widziano z Olą."), ["Ola"]).errors).toHaveLength(1);
  });

  it("allows only links to the site and warns about phrasing that reveals the source", () => {
    expect(checkPrivacy(post("Więcej: https://angielskizpiotrem.online/czasowniki-nieregularne"), [], true).errors).toEqual([]);
    expect(checkPrivacy(post("Starsze: https://angielski.romanczuk.online/czasowniki-nieregularne"), [], true).errors).toEqual([]);
    expect(checkPrivacy(post("Zobacz https://example.com"), []).errors[0]).toMatch(/Link spoza strony/);
    expect(checkPrivacy(post("Moja uczennica powiedziała feeded."), []).warnings).toHaveLength(1);
  });

  it("blocks links and 'link w bio' while the site is not live", () => {
    expect(checkPrivacy(post("Więcej: https://angielski.romanczuk.online/test-poziomu"), [], false).errors[0]).toMatch(/jeszcze nie działa/);
    expect(checkPrivacy(post("Sprawdź swój poziom w 3 minuty: link w bio."), [], false).errors[0]).toMatch(/Odsyła do linku/);
    expect(checkPrivacy(post("Zagraj w trenera, link jest w opisie."), [], false).errors).toHaveLength(1);
    expect(checkPrivacy(post("Sprawdź swój poziom w 3 minuty: link w bio."), [], true).errors).toEqual([]);
    expect(checkPrivacy(post("Odpowiedź w opisie ↓"), [], false).errors).toEqual([]);
  });

  it("blocks a bare site address, any case, while the site is not live", () => {
    for (const text of ["Wejdź na angielskizpiotrem.online", "angielski.romanczuk.online/test", "Zajrzyj: AngielskiZPiotrem.Online"]) {
      expect(checkPrivacy(post(text), [], false).errors).toHaveLength(1);
      expect(checkPrivacy(post(text), [], true).errors).toEqual([]);
    }
  });

  it("reports a linked site address once, not again as a bare address", () => {
    expect(checkPrivacy(post("Więcej: https://angielskizpiotrem.online/test"), [], false).errors).toHaveLength(1);
    expect(checkPrivacy(post("Zobacz https://evil.example/angielskizpiotrem.online"), [], false).errors).toHaveLength(1);
  });

  it("matches the link's host name, not a substring of it", () => {
    for (const url of ["https://evil.example/angielskizpiotrem.online", "https://angielskizpiotrem.online.evil.example/x", "https://evil.example/?u=angielski.romanczuk.online"]) {
      for (const showSite of [true, false]) {
        expect(checkPrivacy(post(`Zobacz ${url}`), [], showSite).errors[0]).toMatch(/Link spoza strony/);
      }
    }
    expect(checkPrivacy(post("Zobacz https://www.angielskizpiotrem.online/x"), [], true).errors).toEqual([]);
    expect(checkPrivacy(post("Zobacz www.angielskizpiotrem.online/x"), [], true).errors).toEqual([]);
    expect(checkPrivacy(post("Zobacz https://ANGIELSKIZPIOTREM.online/x."), [], true).errors).toEqual([]);
  });

  it("rejects malformed posts in the schema", () => {
    expect(postInput.safeParse({ format: "single", topic: "x", slides: [{ kind: "cta" }, { kind: "cta" }], caption: "x" }).success).toBe(false);
    expect(
      postInput.safeParse({ format: "single", topic: "x", slides: [{ kind: "quiz", question: "?", options: ["a", "b"], answer: 3 }], caption: "x" }).success,
    ).toBe(false);
  });
});
