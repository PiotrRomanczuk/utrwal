import { z } from "zod";
import { GAME_SLUGS } from "@/features/games/catalog";
import { exerciseInput } from "../lesson-schema";
import { preparedLesson } from "./types";

/**
 * JSON Schema for Ollama's constrained decoding. Every field the author may skip is REQUIRED here
 * (grammar decoding drops optional fields); "" stands for
 * "none" and is mapped back to null before zod.
 */
const string = { type: "string" };
const item = {
  type: "object",
  required: ["kind", "en", "pl", "example", "ipa", "past", "pastParticiple"],
  properties: { kind: { type: "string", enum: ["word", "idiom", "irregular_verb"] }, en: string, pl: string, example: string, ipa: string, past: string, pastParticiple: string },
};
const exercise = {
  type: "object",
  required: ["type", "prompt", "answers", "explanation", "context"],
  properties: { type: { type: "string", enum: ["gap", "fix", "tfni"] }, prompt: string, answers: { type: "array", items: string }, explanation: string, context: string },
};
/** The author writes no tiles or steps, so it must not set homework in the games that need them. */
const TASK_GAMES = GAME_SLUGS.filter((slug) => slug !== "sortowanie" && slug !== "kolejnosc");
const task = { type: "object", required: ["text", "game"], properties: { text: string, game: { type: "string", enum: [...TASK_GAMES, ""] } } };

export function preparedJsonSchema(): Record<string, unknown> {
  return {
    type: "object",
    required: ["lessonDate", "title", "planMd", "notesMd", "corrections", "teacherNotesMd", "items", "exercises", "tasks", "rationaleMd"],
    properties: {
      lessonDate: string,
      title: string,
      planMd: string,
      notesMd: string,
      corrections: { type: "array", items: string },
      teacherNotesMd: string,
      items: { type: "array", items: item },
      exercises: { type: "array", items: exercise },
      tasks: { type: "array", items: task },
      rationaleMd: string,
    },
  };
}

export function exercisesJsonSchema(): Record<string, unknown> {
  return { type: "object", required: ["exercises"], properties: { exercises: { type: "array", items: exercise } } };
}

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose => typeof value === "object" && value !== null && !Array.isArray(value);

/** Context belongs to tfni only; the model fills the required field with the theme otherwise. */
function normalizeExercises(list: unknown): unknown {
  if (!Array.isArray(list)) return list;
  return list.map((entry) => (isObject(entry) && entry.type !== "tfni" ? { ...entry, context: null } : entry));
}

/** Empty game → null (the model writes "" because of the enum); stray exercise context dropped. */
export function normalizeRaw(raw: unknown): unknown {
  if (!isObject(raw)) return raw;
  const tasks = Array.isArray(raw.tasks) ? raw.tasks.map((entry) => (isObject(entry) && entry.game === "" ? { ...entry, game: null } : entry)) : raw.tasks;
  return { ...raw, tasks, exercises: normalizeExercises(raw.exercises) };
}

export const preparedParse = z.preprocess(normalizeRaw, preparedLesson);
export const exercisesParse = z.preprocess(
  (raw) => (isObject(raw) ? { ...raw, exercises: normalizeExercises(raw.exercises) } : raw),
  z.object({ exercises: z.array(exerciseInput) }),
);
