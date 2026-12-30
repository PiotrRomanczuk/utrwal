"use client";

import { useRef } from "react";
import { Bug, ImagePlus, X } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { IGNORE_ATTR } from "./capture";
import { MAX_IMAGES } from "./report-input";
import { useBugReport } from "./use-bug-report";

const ignore = { [IGNORE_ATTR]: "" };

/**
 * Testing phase: a small "Zgłoś błąd" button on every student and teacher page. Opening it takes a
 * screenshot of what is on screen; the person adds a sentence and, optionally, more screenshots.
 * `token` = the student's link; null in the teacher panel (the session cookie identifies the teacher).
 */
export function ReportButton({ token, size = "student" }: { token: string | null; size?: "student" | "panel" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const report = useBugReport(token);
  const isFull = report.shots.length >= MAX_IMAGES;

  const open = () => {
    dialog.current?.showModal();
    void report.start();
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Zgłoś błąd"
        title="Zgłoś błąd"
        className="press fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 z-10 flex size-11 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-line-strong bg-surface text-ink-2 shadow-[0_4px_14px_rgb(0_0_0/0.12)] hover:text-ink"
        {...ignore}
      >
        <Bug size={20} aria-hidden />
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="bug-report-title"
        className="m-auto w-[min(520px,calc(100%-24px))] max-w-none rounded-lg border-[1.5px] border-line bg-surface p-0 text-ink backdrop:bg-black/40"
        {...ignore}
      >
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id="bug-report-title" className="font-display text-xl font-bold">
              Zgłoś błąd
            </h2>
            <button type="button" onClick={close} aria-label="Zamknij" className="-m-2 cursor-pointer p-2 text-ink-2">
              <X size={20} aria-hidden />
            </button>
          </div>

          {report.phase === "sent" ? (
            <>
              <p>Dzięki! Zgłoszenie dotarło do Piotra.</p>
              <button type="button" onClick={close} className={buttonClass("primary", size)}>
                Zamknij
              </button>
            </>
          ) : (
            <>
              <p className="text-small text-ink-2">Napisz, co nie działa albo co jest niejasne. Zrzut tego ekranu dołączamy sami; możesz go usunąć albo dodać swoje.</p>

              <label className="flex flex-col gap-1 text-[0.8125rem] font-semibold">
                Co się stało?
                <textarea
                  value={report.description}
                  onChange={(event) => report.setDescription(event.target.value)}
                  rows={4}
                  maxLength={2000}
                  placeholder="Np. w dopasowaniu nie widać, które pary są dobrze połączone."
                  className={`${inputClass} resize-y py-2 font-normal`}
                />
              </label>

              <div className="flex flex-wrap gap-2" aria-live="polite">
                {report.isCapturing ? <div className="flex h-24 w-16 items-center justify-center rounded-md bg-sunken text-xs text-ink-2">Zrzut…</div> : null}
                {report.shots.map((shot, i) => (
                  <div key={shot.id} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                    <img src={shot.url} alt={`Zrzut ekranu ${i + 1}`} className="h-24 w-auto rounded-md border border-line object-cover" />
                    <button
                      type="button"
                      onClick={() => report.removeShot(shot.id)}
                      aria-label={`Usuń zrzut ekranu ${i + 1}`}
                      className="absolute -right-2 -top-2 flex size-7 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-surface"
                    >
                      <X size={14} aria-hidden />
                    </button>
                  </div>
                ))}
                {isFull ? null : (
                  <label className={buttonClass("secondary", size, "h-24 flex-col gap-1 text-xs")}>
                    <ImagePlus size={20} aria-hidden />
                    Dodaj zrzut
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(event) => void report.addFiles(event.target.files).then(() => (event.target.value = ""))} />
                  </label>
                )}
              </div>

              {report.error ? (
                <p role="alert" className="text-small text-bad">
                  {report.error}
                </p>
              ) : null}

              <button type="button" onClick={() => void report.send()} disabled={!report.canSend} className={buttonClass("primary", size)}>
                {report.phase === "sending" ? "Wysyłam…" : "Wyślij zgłoszenie"}
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
