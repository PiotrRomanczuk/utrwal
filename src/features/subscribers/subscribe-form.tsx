"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { track } from "@/features/analytics/track";
import { subscribe, type SubscribeState } from "./actions";
import type { SubscribeSource } from "./subscription";

const initialState: SubscribeState = { status: "idle", message: null };

type Props = {
  source: SubscribeSource;
  /** Test result, which picks the materials; null on the home page or for a beginner. */
  level?: string | null;
  title?: string;
  text?: string;
};

const DEFAULT_TITLE = "Ściąga na Twój poziom raz w tygodniu";
const DEFAULT_TEXT = "Jedna krótka lekcja mailem: najczęstsze błędy, słówka i zadania jak z egzaminu. Za darmo, bez spamu.";

/** Mailing-list sign-up (under the test result and on the home page). */
export function SubscribeForm({ source, level = null, title = DEFAULT_TITLE, text = DEFAULT_TEXT }: Props) {
  const [state, formAction, isPending] = useActionState(subscribe, initialState);
  const isDone = state.status === "joined" || state.status === "saved";
  useEffect(() => {
    if (isDone) track("subscribe", { placement: source });
  }, [isDone, source]);
  if (state.status === "joined") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border-[1.5px] border-ok bg-surface p-5">
        <CircleCheck size={22} aria-hidden className="mt-0.5 flex-none text-ok" />
        <div className="flex flex-col gap-1">
          <span className="font-display text-h3 font-bold">Gotowe, jesteś na liście.</span>
          <span className="text-ink-2 text-pretty">
            Ściągi będą przychodzić{state.email ? ` na ${state.email}` : ""}. Wypiszesz się jednym kliknięciem w każdym mailu.
          </span>
        </div>
      </div>
    );
  }
  if (state.status === "saved") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border-[1.5px] border-ok bg-surface p-5">
        <CircleCheck size={22} aria-hidden className="mt-0.5 flex-none text-ok" />
        <div className="flex flex-col gap-1">
          <span className="font-display text-h3 font-bold">Sprawdź skrzynkę.</span>
          <span className="text-ink-2 text-pretty">
            Wysłałem link potwierdzający{state.email ? ` na ${state.email}` : ""}. Kliknij go w ciągu 7 dni, zajrzyj też do
            spamu. Jeśli ten adres jest już na liście, nic nie musisz robić.
          </span>
        </div>
      </div>
    );
  }
  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg border-[1.5px] border-ink bg-surface p-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-h2 font-bold">{title}</h2>
        <p className="text-ink-2 text-pretty">{text}</p>
      </div>
      <input type="hidden" name="source" value={source} />
      <input type="hidden" name="level" value={level ?? ""} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" defaultValue="" />
      <Field id="subscribe-email" name="email" type="email" label="Twój e-mail" autoComplete="email" inputMode="email" required defaultValue={state.email} />
      <label className="flex items-start gap-2.5 text-[0.875rem] text-ink-2">
        <input type="checkbox" name="consent" required defaultChecked={state.hasConsent} className="mt-1 size-4 flex-none accent-ink" />
        <span className="text-pretty">
          Chcę dostawać materiały do nauki angielskiego na ten adres. Mam co najmniej 16 lat albo zapisuję się jako rodzic.
          Szczegóły w <Link href="/polityka-prywatnosci" className="underline">polityce prywatności</Link>.
        </span>
      </label>
      {state.message ? (
        <p role="alert" className="flex items-center gap-1.5 text-[0.875rem] font-medium text-bad">
          <CircleAlert size={14} aria-hidden />
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={isPending} className={buttonClass("primary", "student", "self-start")}>
        {isPending ? "Zapisuję…" : "Zapisz mnie"}
      </button>
    </form>
  );
}
