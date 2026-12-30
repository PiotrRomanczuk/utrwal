import type { ComponentType, ReactNode } from "react";
import { AbsoluteFill, Freeze, Html5Audio, Series, staticFile, useCurrentFrame } from "remotion";
import { at, progress, type Theme } from "./motion";
import { HANDLE, isSiteShown, SITE_HOST } from "./site";

export const END_CARD_SECONDS = 4;

/**
 * Logo outro, direction A "Zakreślacz" (Claude Design "Angielski z Piotrem - logo", 2026-10-13), on the same paper
 * and margin line as the reel (spec seconds, × TEMPO): 0–0.5 s the reel's last frame (`last`) fades out,
 * 0.5–1.0 s the wordmark fades in, 1.0–2.0 s the highlighter paints over "z Piotrem", 2.0 s handle and "Obserwuj"
 * rise 40 px, hold, 3.0–3.5 s the logo fades out, 3.5–3.9 s the reel's first frame (`cover`) fades in, so the last
 * frame equals the first and the platform loop shows no seam.
 */
export function EndCard({ theme, last, cover }: { theme: Theme; last: ReactNode; cover: ReactNode }) {
  const frame = useCurrentFrame();
  const contentOut = progress(frame, 0, 0.5);
  const logoIn = progress(frame, 0.5, 0.5);
  const paint = progress(frame, 1.0, 1.0);
  const follow = progress(frame, 2.0, 0.3);
  const logoOut = progress(frame, 3.0, 0.5);
  const handOver = progress(frame, 3.5, 0.4);
  const logo = logoIn * (1 - logoOut);

  return (
    <AbsoluteFill className={`${theme === "dark" ? "theme-dark" : ""} bg-paper font-sans text-ink`}>
      <div className="absolute bottom-0 left-[44px] top-0 w-[3px] bg-margin" />
      <div className="absolute bottom-[320px] left-[96px] right-[120px] top-[308px] flex flex-col items-start justify-center gap-14" style={{ opacity: logo, transform: `translateY(${24 * (1 - logoIn) - 24 * logoOut}px)` }}>
        <div className="font-display text-[112px] font-extrabold leading-[1.02] tracking-[-0.025em]">
          <div>Angielski</div>
          {/* The highlighted copy is revealed left to right over the plain one, so the text turns dark exactly where the marker has passed. */}
          <div className="relative -ml-[0.18em] w-fit px-[0.18em] pb-[0.08em] pt-[0.02em]">
            z Piotrem
            <span className="absolute inset-0 rounded-[14px] bg-hl px-[0.18em] pb-[0.08em] pt-[0.02em] text-[#15171c]" style={{ clipPath: `inset(0 ${100 - 100 * paint}% 0 0 round 14px)` }}>
              z Piotrem
            </span>
          </div>
        </div>
        <div className="flex flex-col items-start gap-6" style={{ opacity: follow, transform: `translateY(${40 * (1 - follow)}px)` }}>
          <p className="font-mono text-[40px] leading-[1.3] text-ink-2">{HANDLE}</p>
          <p className="rounded-[20px] bg-accent px-9 py-6 text-[36px] font-semibold leading-[1.3] text-on-accent">Obserwuj</p>
        </div>
      </div>
      {isSiteShown() ? (
        <div className="absolute left-[96px] top-[1480px] font-mono text-[26px] text-ink-2" style={{ opacity: logo }}>
          {SITE_HOST}
        </div>
      ) : null}
      <AbsoluteFill style={{ opacity: 1 - contentOut }}>{last}</AbsoluteFill>
      <AbsoluteFill style={{ opacity: handOver, transform: `translateY(${24 * (1 - handOver)}px)` }}>{cover}</AbsoluteFill>
    </AbsoluteFill>
  );
}

/** A reel template followed by the logo outro that hands back to its first frame; `seconds + END_CARD_SECONDS` long. */
/**
 * `previewAudio` (a file in public/, set only by render-plan --preview-audio) plays the chosen sound under the
 * reel to check the beat; published files stay silent and the sound is added in the app.
 */
export function withEndCard<P extends { theme: Theme }>(Template: ComponentType<P>, seconds: number) {
  function WithEndCard(props: P & { previewAudio?: string }) {
    return (
      <>
      {props.previewAudio ? <Html5Audio src={staticFile(props.previewAudio)} /> : null}
      <Series>
        <Series.Sequence durationInFrames={at(seconds)}>
          <Template {...props} />
        </Series.Sequence>
        <Series.Sequence durationInFrames={at(END_CARD_SECONDS)}>
          <EndCard
            theme={props.theme}
            last={
              <Freeze frame={at(seconds) - 1}>
                <Template {...props} />
              </Freeze>
            }
            cover={
              <Freeze frame={0}>
                <Template {...props} />
              </Freeze>
            }
          />
        </Series.Sequence>
      </Series>
      </>
    );
  }
  WithEndCard.displayName = `WithEndCard(${Template.displayName ?? Template.name})`;
  return WithEndCard;
}

/** Frames of a template plus the outro, TEMPO included. */
export const withEndCardFrames = (seconds: number) => at(seconds) + at(END_CARD_SECONDS);
