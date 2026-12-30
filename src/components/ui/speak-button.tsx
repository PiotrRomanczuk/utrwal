"use client";

import { useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";
import { useTrack } from "@/features/events/tracking";
import { isSpeechSupported, speak } from "@/lib/speech";

const subscribe = () => () => undefined;

/** False on the server and in browsers without speech synthesis; stable across hydration. */
export function useSpeechSupported(): boolean {
  return useSyncExternalStore(subscribe, isSpeechSupported, () => false);
}

/** Plays the text aloud, in English unless told otherwise; renders nothing where the browser cannot speak (and on the server). */
type Where = "vocab" | "phrase" | "example" | "verb" | "flashcard";
type Props = { text: string; where: Where; size?: number; className?: string; /** BCP 47 code of the voice. */ speechLang?: string };

export function SpeakButton({ text, where, size = 18, className = "", speechLang = "en-GB" }: Props) {
  const isSupported = useSpeechSupported();
  const track = useTrack();
  if (!isSupported) return null;
  return (
    <button
      type="button"
      onClick={() => {
        speak(text, { lang: speechLang });
        track("audio_played", { where });
      }}
      lang="pl"
      className={`inline-grid size-9 flex-none cursor-pointer place-items-center rounded-md text-accent hover:bg-accent-soft ${className}`}
    >
      <Volume2 size={size} aria-hidden />
      <span className="sr-only">
        Posłuchaj: <span lang={speechLang.split("-")[0]}>{text}</span>
      </span>
    </button>
  );
}
