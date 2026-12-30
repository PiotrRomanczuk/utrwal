import { useCurrentFrame } from "remotion";
import { progress, type Theme } from "../motion";
import { ReelFrame, SiteBadge, wordSize } from "../reel-frame";

export type WordProps = { word: string; ipa: string; meaning: string; example: string; topic: string; theme: Theme };

export const WORD_OF_DAY_SECONDS = 6.5;
const WORD_STEP_SECONDS = 0.25;

/** Strips edge punctuation and case, so "horrendous" matches "horrendous," in the sentence. */
const bare = (token: string) => token.toLowerCase().replace(/^[^\p{L}']+|[^\p{L}']+$/gu, "");

/**
 * "Słowo dnia" (reels spec 2026-10-13): word and IPA stand from 0 s, 1.0 s meaning rises 40 px,
 * 2.0 s the example comes in word by word every 0.25 s, 4.0 s the highlighter paints the word in it,
 * 5.5 s site badge; the logo outro then loops back to the first frame.
 */
export function WordOfDay({ word, ipa, meaning, example, topic, theme }: WordProps) {
  const frame = useCurrentFrame();
  const meaningIn = progress(frame, 1.0);
  const paint = progress(frame, 4.0, 0.5);
  const badge = progress(frame, 5.5);
  const target = new Set(word.split(/\s+/).map(bare));

  return (
    <ReelFrame theme={theme} label={topic}>
      <h1 className="font-display font-extrabold leading-none tracking-[-0.03em]" style={{ fontSize: wordSize(word, 160) }}>
        {word}
      </h1>
      <p className="mt-6 font-mono text-[52px] text-ink-2">{ipa}</p>
      <p className="mt-10 text-[72px] font-medium leading-tight" style={{ opacity: meaningIn, transform: `translateY(${40 * (1 - meaningIn)}px)` }}>
        {meaning}
      </p>
      <div className="mt-12 h-[5px] w-[200px] bg-ink" style={{ opacity: meaningIn }} />
      <p className="mt-12 flex flex-wrap gap-x-[0.26em] text-[60px] leading-[1.45]">
        {example.split(/\s+/).map((token, index) => {
          const shown = progress(frame, 2.0 + index * WORD_STEP_SECONDS);
          const isTarget = target.has(bare(token));
          return (
            <span
              key={index}
              className={`rounded-lg ${isTarget ? "px-2 font-semibold" : ""}`}
              style={{
                opacity: shown,
                ...(isTarget && { backgroundImage: "linear-gradient(var(--color-hl), var(--color-hl))", backgroundRepeat: "no-repeat", backgroundSize: `${100 * paint}% 100%`, color: paint > 0.5 ? "#15171c" : undefined }),
              }}
            >
              {token}
            </span>
          );
        })}
      </p>
      <div className="mt-14">
        <SiteBadge opacity={badge} />
      </div>
    </ReelFrame>
  );
}
