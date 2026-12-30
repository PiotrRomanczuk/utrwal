import { useCurrentFrame } from "remotion";
import { progress, type Theme } from "../motion";
import { ReelFrame, textSize } from "../reel-frame";
import { isSiteShown, SITE_HOST } from "../site";

export type QuizProps = { question: string; options: [string, string, string]; correct: 0 | 1 | 2; cta: string; topic: string; theme: Theme };

export const QUIZ_SECONDS = 9.5;
const LETTERS = ["A", "B", "C"] as const;
/** Long questions and options shrink so four lines never reach the topic label (2026-10-28, D25 overlapped it). */
const QUESTION_SIZES = [[32, 96], [48, 80], [999, 68]] as const;
const OPTION_SIZES = [[30, 66], [42, 58], [999, 52]] as const;

/**
 * "Quiz 3 sekundy" (reels spec 2026-10-13): question and A/B/C stand from 0 s, a 3 s countdown bar
 * shrinks 2–5 s on the beat, the answer lands at 5 s (filled circle, highlighter, others dim),
 * 6 s call to action, 7.5 s site badge (none while the site is off), then the logo outro loops back to the first frame.
 */
export function Quiz({ question, options, correct, cta, topic, theme }: QuizProps) {
  const frame = useCurrentFrame();
  const countdown = progress(frame, 2.0, 3.0);
  const reveal = progress(frame, 5.0);
  const ctaIn = progress(frame, 6.0);
  const badge = progress(frame, 7.5);
  const shown = reveal;
  const optionSize = textSize(options.reduce((longest, option) => (option.length > longest.length ? option : longest), ""), OPTION_SIZES);

  return (
    <ReelFrame theme={theme} label={topic}>
      <h1 className="font-display font-extrabold leading-[1.08] tracking-[-0.02em]" style={{ fontSize: textSize(question, QUESTION_SIZES) }}>
        {question}
      </h1>
      <div className="mt-12 h-[18px] overflow-hidden rounded-full bg-line">
        <div className="h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${1 - countdown})` }} />
      </div>
      <ol className="mt-16 flex flex-col gap-10">
        {options.map((option, index) => {
          const isCorrect = index === correct;
          return (
            <li key={index} className="flex items-center gap-7" style={{ opacity: isCorrect ? 1 : 1 - 0.55 * shown }}>
              <span className="relative grid size-[112px] flex-none place-items-center rounded-full border-[6px] border-ink font-mono text-[50px] font-medium">
                {isCorrect ? <span className="absolute inset-0 rounded-full bg-ok" style={{ opacity: shown, transform: `scale(${0.6 + 0.4 * shown})` }} /> : null}
                <span className="relative" style={{ color: isCorrect && shown > 0.5 ? "var(--color-paper)" : undefined }}>
                  {LETTERS[index]}
                </span>
              </span>
              <span className="relative font-semibold leading-tight" style={{ fontSize: optionSize }}>
                {isCorrect ? <span className="absolute -inset-x-3 inset-y-1 rounded-lg bg-hl" style={{ opacity: shown }} /> : null}
                <span className="relative" style={{ color: isCorrect && shown > 0.5 ? "#15171c" : undefined }}>
                  {option}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mt-16 font-display text-[60px] font-bold leading-tight" style={{ opacity: ctaIn, transform: `translateY(${24 * (1 - ctaIn)}px)` }}>
        {cta}
      </p>
      {/* Without the site there is no badge: the handle follows in the outro, and a pill here would sit on the brand label. */}
      {isSiteShown() ? (
        <p className="mt-6 self-start rounded-xl bg-accent px-7 py-4 font-mono text-[38px] font-medium text-on-accent" style={{ opacity: badge }}>
          {SITE_HOST}
        </p>
      ) : null}
    </ReelFrame>
  );
}
