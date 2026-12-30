import { useCurrentFrame } from "remotion";
import { at, type Theme } from "../motion";
import { ReelFrame, SiteBadge, wordSize } from "../reel-frame";

type Card = { word: string; meaning: string };
export type ThreeWordsProps = { words: [Card, Card, Card]; cta: string; topic: string; theme: Theme };

export const THREE_WORDS_SECONDS = 9;
const CARD_SECONDS = 2.5;

/**
 * "3 słowa w 9 sekund" (reels spec 2026-10-13): three word cards cut hard on the beat at 0 / 2.5 / 5.0 s,
 * a call-to-action card at 7.5 s; the logo outro then loops back to the first card.
 */
export function ThreeWords({ words, cta, topic, theme }: ThreeWordsProps) {
  const frame = useCurrentFrame();
  const index = Math.floor(frame / at(CARD_SECONDS));

  if (index >= words.length) {
    return (
      <ReelFrame theme={theme} label={topic}>
        <p className="font-display text-[104px] font-extrabold leading-[1.08] tracking-[-0.02em]">{cta}</p>
        <div className="mt-14">
          <SiteBadge />
        </div>
      </ReelFrame>
    );
  }

  const card = words[index];
  return (
    <ReelFrame theme={theme} label={`${topic} · ${index + 1}/${words.length}`}>
      <h1 className="font-display font-extrabold leading-none tracking-[-0.03em]" style={{ fontSize: wordSize(card.word, 176) }}>
        {card.word}
      </h1>
      <div className="mt-14 h-[5px] w-[200px] bg-ink" />
      <p className="mt-14 text-[84px] font-medium leading-tight">{card.meaning}</p>
    </ReelFrame>
  );
}
