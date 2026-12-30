import type { Slide } from "./post-schema";
import { display, MarkedText, MarkIcon, MarkLabel } from "./slide-parts";
import { ctaBadge } from "./site";
import { CTA_DEFAULTS, type SlideColors } from "./slide-tokens";

// One component per slide kind; sizes in px on the 1080 canvas follow the Claude Design spec.

type Of<K extends Slide["kind"]> = { slide: Extract<Slide, { kind: K }>; colors: SlideColors };

export function Cover({ slide, colors }: Of<"cover">) {
  return (
    <div tw="flex flex-col items-start">
      <div tw={`flex text-[104px] leading-[1.02] tracking-[-2.6px] ${display}`}>{slide.title}</div>
      {slide.subtitle ? <MarkedText text={slide.subtitle} highlight={slide.subtitle} colors={colors} size={40} leading={1.5} tw="mt-[44px]" /> : null}
    </div>
  );
}

export function Word({ slide, colors }: Of<"word">) {
  return (
    <div tw="flex flex-col items-start">
      <div tw={`flex text-[120px] leading-[1] tracking-[-3px] ${display}`}>{slide.en}</div>
      {slide.ipa ? <div tw={`flex mt-[28px] font-mono text-[40px] leading-[1.3] text-[${colors.ink2}]`}>{slide.ipa}</div> : null}
      <div tw="flex mt-[28px] text-[52px] leading-[1.2] font-medium">{slide.pl}</div>
      {slide.example ? (
        <div tw="flex flex-col w-full">
          <div tw={`flex mt-[40px] mb-[40px] w-[160px] h-[3px] bg-[${colors.line}]`} />
          <MarkedText text={slide.example} highlight={slide.en} colors={colors} size={44} leading={1.55} />
        </div>
      ) : null}
    </div>
  );
}

export function Mistake({ slide, colors }: Of<"mistake">) {
  return (
    <div tw="flex flex-col">
      <MarkLabel kind="bad" colors={colors} />
      <div tw={`flex mt-[18px] text-[56px] leading-[1.25] text-[${colors.ink2}] line-through decoration-[${colors.bad}]`}>{slide.wrong}</div>
      <div tw="flex flex-col mt-[56px]">
        <MarkLabel kind="ok" colors={colors} />
        <div tw="flex mt-[18px] text-[56px] leading-[1.25] font-semibold">{slide.right}</div>
        <div tw={`flex mt-[8px] w-full h-[5px] bg-[${colors.ok}]`} />
      </div>
      {slide.note ? <div tw={`flex mt-[56px] pt-[28px] border-t-[3px] border-[${colors.line}] text-[36px] leading-[1.45] text-[${colors.ink2}]`}>{slide.note}</div> : null}
    </div>
  );
}

export function Rule({ slide, colors }: Of<"rule">) {
  return (
    <div tw="flex flex-col items-start">
      <div tw={`flex text-[72px] leading-[1.08] tracking-[-1.4px] ${display}`}>{slide.title}</div>
      <MarkedText text={slide.body} highlight={slide.example} colors={colors} size={44} leading={1.55} tw="mt-[40px]" />
    </div>
  );
}

export function Quiz({ slide, colors }: Of<"quiz">) {
  const reveal = slide.reveal === true;
  // Long questions and four options would overflow the 4:5 canvas at the spec sizes, so both shrink.
  const questionSize = slide.question.length <= 60 ? 72 : slide.question.length <= 90 ? 60 : 52;
  const rowPad = slide.options.length === 4 ? 18 : 26;
  return (
    <div tw="flex flex-col w-full">
      <div tw={`flex text-[${questionSize}px] leading-[1.08] tracking-[-1.4px] ${display}`}>{slide.question}</div>
      <div tw="flex flex-col mt-[40px]">
        {slide.options.map((option, index) => {
          const isAnswer = reveal && index === slide.answer;
          const dim = reveal && !isAnswer;
          const circle = isAnswer ? `border-[${colors.ok}] bg-[${colors.ok}] text-[${colors.paper}]` : `border-[${colors.line}] text-[${dim ? colors.ink2 : colors.ink}]`;
          return (
            <div key={option} tw={`flex items-center py-[${rowPad}px] border-t-[3px] border-[${colors.line}] text-[${dim ? colors.ink2 : colors.ink}]`}>
              <div tw={`flex w-[56px] h-[56px] items-center justify-center rounded-full border-[3px] font-mono font-medium text-[30px] ${circle}`}>{"ABCD"[index]}</div>
              <MarkedText text={option} highlight={isAnswer ? option : undefined} colors={colors} size={44} leading={1.3} tw="flex-1 ml-[24px]" />
              {isAnswer ? <MarkIcon kind="ok" color={colors.ok} size={44} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Cta({ slide, colors }: Of<"cta">) {
  const text = slide.text ?? CTA_DEFAULTS.text;
  return (
    <div tw="flex flex-col items-start">
      <MarkedText text={text} highlight={text.split(/[ ,]/)[0]} colors={colors} size={76} leading={1.08} tw={`tracking-[-1.5px] ${display}`} radius={10} />
      <div tw={`flex mt-[44px] text-[44px] leading-[1.4] text-[${colors.ink2}]`}>{slide.body ?? CTA_DEFAULTS.body}</div>
      <div tw={`flex mt-[44px] max-w-full px-[36px] py-[28px] rounded-[20px] bg-[${colors.accent}] text-[${colors.onAccent}] text-[36px] leading-[1.3] font-semibold`}>
        {ctaBadge(slide.badge)}
      </div>
    </div>
  );
}

export function SlideBody({ slide, colors }: { slide: Slide; colors: SlideColors }) {
  switch (slide.kind) {
    case "cover":
      return <Cover slide={slide} colors={colors} />;
    case "word":
      return <Word slide={slide} colors={colors} />;
    case "mistake":
      return <Mistake slide={slide} colors={colors} />;
    case "rule":
      return <Rule slide={slide} colors={colors} />;
    case "quiz":
      return <Quiz slide={slide} colors={colors} />;
    case "cta":
      return <Cta slide={slide} colors={colors} />;
  }
}
