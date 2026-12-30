import { useCallback, useEffect, useRef, useState } from "react";
import { speak } from "@/lib/speech";

/** Some browsers never report the end of speech; the bars must not move for longer than this (WCAG 2.2.2). */
const MAX_WAVE_MS = 5000;

/** Speaks a text and says whether it is still being heard. */
export function useSpeaking(speechLang: string | null) {
  const [isSpeaking, setSpeaking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Starting a new text cuts off the old one, whose late "end" must not stop the new wave.
  const latest = useRef(0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const speakAloud = useCallback((text: string, isSlow: boolean) => {
    latest.current += 1;
    const current = latest.current;
    const stop = () => {
      if (latest.current === current) setSpeaking(false);
    };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(stop, MAX_WAVE_MS);
    setSpeaking(true);
    speak(text, { isSlow, lang: speechLang ?? undefined, onEnd: stop });
  }, [speechLang]);

  return { isSpeaking, speakAloud };
}

/** Three moving bars in place of the speaker icon, the same size so the button does not jump. */
export function SoundWave() {
  return (
    <span aria-hidden data-testid="sound-wave" className="flex size-5 items-center justify-center gap-[3px]">
      <span className="h-3 w-[3px] animate-wave rounded-full bg-current" />
      <span className="h-5 w-[3px] animate-wave rounded-full bg-current [animation-delay:-350ms]" />
      <span className="h-3.5 w-[3px] animate-wave rounded-full bg-current [animation-delay:-150ms]" />
    </span>
  );
}
