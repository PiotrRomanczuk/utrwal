"use client";

import { useCallback, useRef, useState } from "react";
import { captureViewport, describeViewport, shrinkImage } from "./capture";
import { MAX_IMAGES, REPORTER_TOKEN_HEADER } from "./report-input";

export type Shot = { id: number; blob: Blob; url: string; isAuto: boolean };
export type Phase = "editing" | "sending" | "sent";

/** Draft of one report: automatic screenshot, added screenshots, description, and sending. */
export function useBugReport(token: string | null) {
  const [shots, setShots] = useState<Shot[]>([]);
  const [description, setDescription] = useState("");
  const [isCapturing, setIsCapturing] = useState(false);
  const [phase, setPhase] = useState<Phase>("editing");
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);

  const addShot = useCallback((blob: Blob, isAuto: boolean) => {
    const shot = { id: nextId.current++, blob, url: URL.createObjectURL(blob), isAuto };
    setShots((current) => (current.length >= MAX_IMAGES ? current : isAuto ? [shot, ...current] : [...current, shot]));
  }, []);

  const removeShot = useCallback((id: number) => {
    setShots((current) => {
      const gone = current.find((shot) => shot.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return current.filter((shot) => shot.id !== id);
    });
  }, []);

  /** Called when the dialog opens: a fresh draft that starts with what is on screen. */
  const start = useCallback(async () => {
    setShots((current) => {
      current.forEach((shot) => URL.revokeObjectURL(shot.url));
      return [];
    });
    setDescription("");
    setPhase("editing");
    setError(null);
    setIsCapturing(true);
    const blob = await captureViewport();
    setIsCapturing(false);
    if (blob) addShot(blob, true);
  }, [addShot]);

  const addFiles = useCallback(
    async (files: FileList | null) => {
      for (const file of Array.from(files ?? []).slice(0, MAX_IMAGES)) {
        const blob = await shrinkImage(file);
        if (blob) addShot(blob, false);
        else setError("Nie udało się wczytać tego obrazka.");
      }
    },
    [addShot],
  );

  const send = useCallback(async () => {
    setPhase("sending");
    setError(null);
    const form = new FormData();
    form.set("description", description);
    form.set("pagePath", `${window.location.pathname}${window.location.search}`);
    form.set("viewport", describeViewport());
    form.set("userAgent", navigator.userAgent);
    shots.forEach((shot, i) => form.append("images", shot.blob, `zrzut-${i + 1}.jpg`));
    try {
      const headers: Record<string, string> = token ? { [REPORTER_TOKEN_HEADER]: token } : {};
      const response = await fetch("/api/bug-reports", { method: "POST", headers, body: form });
      if (response.ok) return setPhase("sent");
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Nie udało się wysłać. Spróbuj jeszcze raz.");
    } catch {
      setError("Brak połączenia. Spróbuj jeszcze raz.");
    }
    setPhase("editing");
  }, [token, description, shots]);

  const canSend = phase === "editing" && !isCapturing && (description.trim() !== "" || shots.length > 0);
  return { shots, description, setDescription, isCapturing, phase, error, canSend, start, addFiles, removeShot, send };
}
