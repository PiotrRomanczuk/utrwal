import type { Production } from "./plan-schema";
import type { PostInput, Slide } from "./post-schema";
import { isSiteShown, SITE_HOSTS } from "./site";

/** A post, optionally with the content-plan texts (TikTok caption, reel script) that also get published or spoken. */
type CheckedPost = PostInput & { captionShort?: string | null; production?: Production | null };

export type PrivacyCheck = { errors: string[]; warnings: string[] };

/** Phrases that tell readers the post is about one real student's lesson. */
const SOURCE_HINTS = [
  /moj[aey]? uczenn?ic[aey]/i,
  /mój uczeń/i,
  /\buczeń\b.*\bpowiedział/i,
  /na (ostatniej|dzisiejszej|wczorajszej) lekcji/i,
  /\bmoj[aei] uczni/i,
  /\bkonkurs\w*\b.*\b20\d\d\b/i,
];

const DATE = /\b\d{1,2}[./]\d{1,2}([./]\d{2,4})?\b/;
const LINK = /\bhttps?:\/\/\S+|\bwww\.\S+/gi;
const EMAIL = /\S+@\S+\.\S+/;
/** "link w bio", "link jest w opisie": a call to a site that is not live yet. */
export const LINK_HINT = /\blink\w*\s+(jest\s+)?w\s+(bio|opisie|profilu)\b/i;

/** Host of a link found in a text ("www." added by the regex gets a scheme), without "www."; null when it does not parse. */
function linkHost(url: string): string | null {
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Errors for the links in one text; the site's own hosts are matched by host name, not as a substring. */
function linkErrors(text: string, showSite: boolean): string[] {
  return (text.match(LINK) ?? []).flatMap((url) => {
    const host = linkHost(url);
    if (!host || !SITE_HOSTS.includes(host)) return [`Link spoza strony: ${url}`];
    return showSite ? [] : [`Link do strony, która jeszcze nie działa (SHOW_SITE wyłączone): ${url}`];
  });
}

function slideTexts(slide: Slide): string[] {
  switch (slide.kind) {
    case "cover":
      return [slide.title, slide.subtitle ?? ""];
    case "mistake":
      return [slide.wrong, slide.right, slide.note ?? ""];
    case "word":
      return [slide.en, slide.pl, slide.example ?? "", slide.ipa ?? ""];
    case "rule":
      return [slide.title, slide.body];
    case "quiz":
      return [slide.question, ...slide.options];
    case "cta":
      return [slide.text ?? "", slide.body ?? "", slide.badge ?? ""];
  }
}

function productionTexts(production: Production | null | undefined): string[] {
  if (!production) return [];
  if (production.kind === "voice") return [production.shot, production.voiceover];
  return Object.values(production.props).flatMap((value) => (Array.isArray(value) ? value : [value])).filter((value): value is string => typeof value === "string");
}

export function postTexts(post: CheckedPost): string[] {
  return [post.topic, post.caption, post.captionShort ?? "", ...post.hashtags, ...post.slides.flatMap(slideTexts), ...productionTexts(post.production)].filter(Boolean);
}

/**
 * Blocks anything that could point at a student: first names, dates, contact details, links
 * other than the site, and while the site is not live (SHOW_SITE off) any link, bare site address or "link w bio".
 * Warns about phrasing that reveals the post comes from a specific lesson.
 */
export function checkPrivacy(post: CheckedPost, studentNames: readonly string[], showSite = isSiteShown()): PrivacyCheck {
  const errors: string[] = [];
  const warnings: string[] = [];
  const texts = postTexts(post);
  const names = [...new Set(studentNames.map((name) => name.trim()).filter((name) => name.length >= 2))];

  for (const text of texts) {
    for (const name of names) {
      // Whole word, any case, also Polish inflections (Gosia → Gosi, Gosią, Gosiu). Names ending in -a
      // take only vowel endings, so "Ola" does not fire on "old"; other names allow a short suffix.
      const pattern = /a$/i.test(name) && name.length >= 3 ? `${name.slice(0, -1)}[aąeęiouy]?` : `${name}\\p{L}{0,3}`;
      if (new RegExp(`(^|[^\\p{L}])${pattern}($|[^\\p{L}])`, "iu").test(text)) errors.push(`Imię ucznia („${name}”) w: „${text}”`);
    }
    if (DATE.test(text)) errors.push(`Data w: „${text}” (daty wiążą post z konkretną lekcją)`);
    if (EMAIL.test(text)) errors.push(`Adres e-mail w: „${text}”`);
    const linkProblems = linkErrors(text, showSite);
    errors.push(...linkProblems);
    // A bare address ("angielskizpiotrem.online", no scheme) is just as much a pointer to the site.
    if (!showSite && !linkProblems.length && SITE_HOSTS.some((host) => text.toLowerCase().includes(host))) {
      errors.push(`Adres strony, która jeszcze nie działa (SHOW_SITE wyłączone): „${text}”`);
    }
    if (!showSite && LINK_HINT.test(text)) errors.push(`Odsyła do linku, a strony jeszcze nie ma: „${text}”`);
    for (const hint of SOURCE_HINTS) {
      if (hint.test(text)) warnings.push(`Zdradza źródło (lekcję/ucznia): „${text}”`);
    }
  }
  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
}
