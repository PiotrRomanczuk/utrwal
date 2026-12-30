import { z } from "zod";
import { checkPostShape, postShape } from "./post-schema";

const line = (max: number) => z.string().trim().min(1).max(max);

/** Where a post goes; only Instagram feed posts are published automatically, the rest by hand. */
export const PLATFORMS = ["instagram", "tiktok", "facebook"] as const;

/**
 * Series of the 30-day plan (vault: analysis/2026-10-26-angielski-z-piotrem-plan-tresci-30-dni):
 * S1 shared mistakes, S2 exams or work & travel, S3 quiz, Sunday review, plus profile posts.
 */
export const SERIES = ["wspolne", "egzaminy", "praca", "quiz", "powtorka", "profil"] as const;

/** Remotion compositions in video/src/Root.tsx. */
export const REEL_TEMPLATES = ["WrongRight", "Quiz", "WordOfDay", "ThreeWords", "Countdown"] as const;

/**
 * How a reel gets made: a Remotion template with its props (popular sound added in the app), or the
 * notebook-from-above shot with the teacher's voice-over.
 */
export const production = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("remotion"),
    template: z.enum(REEL_TEMPLATES),
    props: z.record(z.string(), z.unknown()),
  }),
  z.object({
    kind: z.literal("voice"),
    shot: line(600),
    voiceover: line(1500),
    seconds: z.number().int().min(5).max(90),
  }),
]);

/** A planned post: the generator's post plus the plan fields. `plannedAt` is Warsaw wall-clock time. */
export const plannedPost = postShape
  .extend({
    plannedAt: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
      .optional(),
    platforms: z.array(z.enum(PLATFORMS)).min(1).default(["instagram"]),
    series: z.enum(SERIES).optional(),
    captionShort: line(300).optional(),
    production: production.optional(),
  })
  .superRefine(checkPostShape)
  .superRefine((post, ctx) => {
    if (post.production && post.format !== "reel")
      ctx.addIssue({ code: "custom", path: ["production"], message: "Scenariusz produkcji ma tylko rolka" });
  });

/** A file of drafts: generated posts or a hand-written plan; plan fields are optional. */
export const planBatch = z.object({ posts: z.array(plannedPost).min(1).max(60) });

export type PlannedPost = z.infer<typeof plannedPost>;
export type Production = z.infer<typeof production>;
export type Platform = (typeof PLATFORMS)[number];
