/** CEFR levels, skills and exam tracks. */

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];

/** Levels with a programme. C2 exists in the data but has no content yet, so the panel does not offer it. */
export const TEACHING_LEVELS: readonly CefrLevel[] = ["A1", "A2", "B1", "B2", "C1"];

export const SKILLS = [
  { id: "grammar", label: "gramatyka" },
  { id: "vocabulary", label: "słownictwo" },
  { id: "reading", label: "czytanie" },
  { id: "listening", label: "słuchanie" },
  { id: "writing", label: "pisanie" },
  { id: "speaking", label: "mówienie" },
] as const;
export type Skill = (typeof SKILLS)[number]["id"];
export const SKILL_IDS = SKILLS.map((skill) => skill.id) as [Skill, ...Skill[]];

export const TRACKS = [
  { id: "general", label: "ogólny", target: null },
  { id: "e8", label: "egzamin ósmoklasisty", target: "A2" },
  { id: "matura-p", label: "matura podstawowa", target: "B1" },
  { id: "matura-r", label: "matura rozszerzona", target: "B2" },
  { id: "cambridge-a2", label: "Cambridge A2 Key", target: "A2" },
  { id: "cambridge-b1", label: "Cambridge B1 Preliminary", target: "B1" },
  { id: "cambridge-b2", label: "Cambridge B2 First", target: "B2" },
  { id: "cambridge-c1", label: "Cambridge C1 Advanced", target: "C1" },
] as const satisfies readonly { id: string; label: string; target: CefrLevel | null }[];
export type Track = (typeof TRACKS)[number]["id"];
export const TRACK_IDS = TRACKS.map((track) => track.id) as [Track, ...Track[]];

export type SkillLevel = { skill: Skill; level: CefrLevel };

export function trackLabel(track: Track): string {
  return TRACKS.find((entry) => entry.id === track)?.label ?? track;
}

/**
 * One short line for the panel: the most common level, then the skills that differ.
 * All B2 except writing B1 → "B2 · pisanie B1". No levels set → "".
 */
export function levelSummary(levels: readonly SkillLevel[]): string {
  if (!levels.length) return "";
  const counts = new Map<CefrLevel, number>();
  for (const { level } of levels) counts.set(level, (counts.get(level) ?? 0) + 1);
  const base = [...counts.entries()].sort((a, b) => b[1] - a[1] || CEFR_LEVELS.indexOf(a[0]) - CEFR_LEVELS.indexOf(b[0]))[0][0];
  const exceptions = SKILLS.flatMap(({ id, label }) => {
    const entry = levels.find((level) => level.skill === id);
    return entry && entry.level !== base ? [`${label} ${entry.level}`] : [];
  });
  return [base, ...exceptions].join(" · ");
}

/** The matura book belongs to the extended-matura track and needs the exam date for its countdown. */
export function hasMaturaBook(student: { track: Track; examDate: string | null }): student is { track: "matura-r"; examDate: string } {
  return student.track === "matura-r" && student.examDate !== null;
}
