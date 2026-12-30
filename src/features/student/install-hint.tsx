"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { detectInstallMode, type InstallMode as Mode } from "@/features/student/install-platform";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const DISMISSED_KEY = "ln-install-hint-dismissed";
const HOME_SCREEN = "Dodaj tę stronę do ekranu głównego";

const TEXT: Record<Exclude<Mode, "hidden">, { title: string; body: string }> = {
  ios: {
    title: HOME_SCREEN,
    body: "Stuknij Udostępnij (ikona kwadratu ze strzałką) i wybierz „Do ekranu początkowego”.",
  },
  android: { title: HOME_SCREEN, body: "Ćwiczenia otworzysz jednym stuknięciem, jak aplikację." },
  "other-mobile": {
    title: HOME_SCREEN,
    body: "W menu przeglądarki (⋮) wybierz „Dodaj do ekranu głównego”. Ćwiczenia otworzysz jednym stuknięciem.",
  },
  desktop: { title: "Zapisz stronę startową", body: "Dodaj tę stronę do zakładek (Ctrl+D / ⌘D), żeby zawsze trafiać na start." },
};

function isStandalone(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia("(display-mode: standalone)").matches;
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Rendered on the home page only, so whatever gets saved is the student's start page,
 * never a game or the daily review. Phones: home screen. Computers: a bookmark.
 * Sits in the page flow (never covers content). Place it last on the page: it appears after hydration,
 * so anything below it would shift down just as the student reached for a card.
 */
export function InstallHint() {
  const [mode, setMode] = useState<Mode>("hidden");
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const isPhone = window.matchMedia("(pointer: coarse) and (max-width: 820px)").matches;
    const isDesktop = !isPhone && window.matchMedia("(pointer: fine)").matches;
    const first = detectInstallMode({ userAgent: navigator.userAgent, isStandalone: isStandalone(), isPhone, isDesktopPointer: isDesktop });
    if (first === "hidden" || wasDismissed()) return;
    // Shown after mount only, so the server and client render the same (empty) markup first.
    const timer = window.setTimeout(() => setMode(first), 0);
    const onPrompt = (event: Event) => {
      // On a computer the bookmark hint stays; installing is only offered on phones.
      if (isDesktop) return;
      event.preventDefault();
      setPrompt(event as InstallPrompt);
      setMode("android");
    };
    const onInstalled = () => setMode("hidden");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "hidden") return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // Private mode: the hint just comes back next time.
    }
    setMode("hidden");
  }

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setMode("hidden");
  }

  const { title, body } = TEXT[mode];
  return (
    <aside aria-label={title} className="relative flex animate-enter flex-col gap-2 rounded-lg border-[1.5px] border-line bg-surface py-4 pl-4 pr-12">
      <span className="font-semibold">{title}</span>
      <span className="text-small text-ink-2 text-pretty">{body}</span>
      {mode === "android" ? (
        <button type="button" onClick={install} className={buttonClass("primary", "student", "self-start")}>
          Dodaj
        </button>
      ) : null}
      <button
        type="button"
        aria-label="Zamknij podpowiedź"
        onClick={dismiss}
        className="absolute right-1 top-1 grid size-11 cursor-pointer place-items-center text-ink-2"
      >
        <X size={18} aria-hidden />
      </button>
    </aside>
  );
}
