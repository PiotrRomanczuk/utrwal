import type { PostFormat, PostTheme, Slide } from "./post-schema";
import { SlideBody } from "./slide-layouts";
import { footerLabel } from "./site";
import { BRAND, SLIDE_THEMES, slideSize } from "./slide-tokens";

export type FrameProps = { slide: Slide; position: number; total: number; format: PostFormat; theme: PostTheme };

/** Notebook page: margin line, brand and counter on top, site (or the handle before launch) and swipe hint at the bottom. */
export function SlideFrame({ slide, position, total, format, theme }: FrameProps) {
  const colors = SLIDE_THEMES[theme];
  const size = slideSize(format);
  const isReel = format === "reel";
  const hint = slide.kind !== "cta" && total > 1 && position < total ? "Przesuń →" : total === 1 && slide.kind === "quiz" && !slide.reveal ? "Odpowiedź w opisie ↓" : null;
  return (
    <div tw={`flex flex-col relative w-full h-full bg-[${colors.paper}] text-[${colors.ink}] font-sans pt-[64px] pl-[64px] pr-[${size.padRight}px] pb-[${size.padBottom}px]`}>
      <div tw={`flex absolute left-[40px] top-[150px] bottom-[${size.padBottom + 86}px] w-[3px] bg-[${colors.margin}]`} />
      <div tw="flex justify-between items-center h-[40px] text-[28px] leading-[1]">
        <div tw="flex font-semibold">{BRAND.name}</div>
        <div tw={`flex font-mono text-[${colors.ink2}]`}>{`${position}/${total}`}</div>
      </div>
      <div tw={`flex flex-col flex-1 items-start pt-[48px] ${isReel ? "justify-start pb-[420px]" : "justify-center pb-[48px]"}`}>
        <SlideBody slide={slide} colors={colors} />
      </div>
      <div tw="flex justify-between items-center h-[36px] text-[26px] leading-[1]">
        <div tw={`flex font-mono text-[${colors.ink2}]`}>{footerLabel()}</div>
        {hint ? <div tw={`flex font-semibold text-[${colors.accent}]`}>{hint}</div> : null}
      </div>
    </div>
  );
}
