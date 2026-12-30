import { z } from "zod";

const line = (max: number) => z.string().trim().min(1).max(max);

/** One slide; every kind is a fixed layout, so posts look the same week after week. */
export const slideInput = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("cover"),
    title: line(80),
    subtitle: line(120).optional(),
  }),
  z.object({
    kind: z.literal("mistake"),
    wrong: line(90),
    right: line(90),
    note: line(160).optional(),
  }),
  z.object({
    kind: z.literal("word"),
    en: line(40),
    pl: line(60),
    example: line(120).optional(),
    ipa: line(40).optional(),
  }),
  /** `example` is highlighted inside `body` when it appears there verbatim. */
  z.object({
    kind: z.literal("rule"),
    title: line(60),
    body: line(260),
    example: line(120).optional(),
  }),
  /** `reveal: true` renders the quiz-answer variant (correct option highlighted). */
  z.object({
    kind: z.literal("quiz"),
    question: line(120),
    options: z.array(line(50)).min(2).max(4),
    answer: z.number().int().min(0).max(3),
    reveal: z.boolean().optional(),
  }),
  /** Three fixed parts: headline (first word highlighted), body, badge with the game link. */
  z.object({
    kind: z.literal("cta"),
    text: line(100).optional(),
    body: line(100).optional(),
    badge: line(80).optional(),
  }),
]);

/** carousel / single are 4:5 feed posts; reel is the 9:16 first frame of a video (one cover slide). */
export const POST_FORMATS = ["carousel", "single", "reel"] as const;
export const POST_THEMES = ["light", "dark"] as const;

/** The post object without the cross-field rules; also the JSON schema handed to the LLM. */
export const postShape = z.object({
  format: z.enum(POST_FORMATS),
  theme: z.enum(POST_THEMES).default("light"),
  /** Internal label for the queue, never published. */
  topic: line(80),
  slides: z.array(slideInput).min(1).max(10),
  caption: line(2000),
  hashtags: z
    .array(
      z
        .string()
        .trim()
        .regex(/^#[\p{L}\p{N}_]+$/u, "Hashtag: #słowo bez spacji"),
    )
    .max(15)
    .default([]),
});

/** Cross-field rules of a post; also applied to planned posts (plan-schema.ts). */
export function checkPostShape(post: z.infer<typeof postShape>, ctx: z.RefinementCtx) {
  if (post.format === "single" && post.slides.length !== 1)
    ctx.addIssue({
      code: "custom",
      path: ["slides"],
      message: "Post „single” ma dokładnie jeden slajd",
    });
  if (post.format === "carousel" && post.slides.length < 2)
    ctx.addIssue({
      code: "custom",
      path: ["slides"],
      message: "Karuzela ma od 2 do 10 slajdów",
    });
  if (
    post.format === "reel" &&
    (post.slides.length !== 1 || post.slides[0].kind !== "cover")
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["slides"],
      message: "Rolka ma dokładnie jeden slajd typu cover (pierwsza klatka)",
    });
  }
  post.slides.forEach((slide, index) => {
    if (slide.kind === "quiz" && slide.answer >= slide.options.length)
      ctx.addIssue({
        code: "custom",
        path: ["slides", index, "answer"],
        message: "Odpowiedź spoza listy opcji",
      });
  });
}

export const postInput = postShape.superRefine(checkPostShape);

/** A file of drafts written by the social skill. */
export const postBatch = z.object({ posts: z.array(postInput).min(1).max(20) });

export type Slide = z.infer<typeof slideInput>;
export type PostInput = z.infer<typeof postInput>;
export type PostFormat = (typeof POST_FORMATS)[number];
export type PostTheme = (typeof POST_THEMES)[number];
