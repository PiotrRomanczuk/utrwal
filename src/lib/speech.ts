import { reportLive } from "@/features/live/report";

/** Browser speech synthesis (free, offline-capable); every caller must cope with it being missing. */
export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang === lang) ?? voices.find((voice) => voice.lang.startsWith(lang.split("-")[0]));
}

export function speak(text: string, { isSlow = false, lang = "en-GB", onEnd }: { isSlow?: boolean; lang?: string; /** Also called when the speech is cut off or fails. */ onEnd?: () => void } = {}): void {
  if (!isSpeechSupported()) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = isSlow ? 0.6 : 0.9;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  const voice = voiceFor(lang);
  if (voice) utterance.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  // The teacher's live view shows (and can replay) what was just said on the student's page.
  reportLive({ type: "audio", text, isSlow });
}
