/**
 * Privacy scrub for anything that goes into the writer prompt: only first names may leave the DB.
 * Removes e-mails, links, phone numbers, tokens, the word after the student's first name when it is
 * capitalised (a surname), and capitalised words with typical Polish surname endings.
 */
const EMAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const URL = /\bhttps?:\/\/\S+|\bwww\.\S+/g;
const PHONE = /(?:\+?\d[\d\s-]{7,}\d)/g;
const TOKEN = /\b[A-Za-z0-9_-]{24,}\b/g;
const SURNAME = /\b[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+(?:ski|ska|cki|cka|dzki|dzka|wicz|czuk|czyk|owski|owska|ewski|ewska)\b/g;
const NOT_SURNAMES = new Set(["Polski", "Polska", "Angielski", "Francuski", "Niemiecki", "Rosyjski", "Hiszpański", "Włoski"]);

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function scrubText(text: string, firstName: string): string {
  let out = text
    .replace(EMAIL, "[e-mail]")
    .replace(URL, "[link]")
    .replace(PHONE, (match) => (/^\d{4}-\d{2}-\d{2}$/.test(match) ? match : "[telefon]"))
    .replace(TOKEN, "[token]");
  if (firstName) {
    const afterName = new RegExp(`\\b(${escapeRegExp(firstName)}[a-ząćęłńóśźż]{0,3})\\s+[A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+`, "g");
    out = out.replace(afterName, "$1");
  }
  out = out.replace(SURNAME, (word) => (NOT_SURNAMES.has(word) ? word : "[nazwisko]"));
  return out.replace(/[ \t]{2,}/g, " ").trim();
}

/** Scrubs every string inside a JSON-like value (used for the free-form student profile). */
export function scrubDeep(value: unknown, firstName: string): unknown {
  if (typeof value === "string") return scrubText(value, firstName);
  if (Array.isArray(value)) return value.map((entry) => scrubDeep(entry, firstName));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, scrubDeep(entry, firstName)]));
  }
  return value;
}
