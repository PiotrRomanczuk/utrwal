"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { unsubscribe, type UnsubscribeState } from "./unsubscribe";

const initialState: UnsubscribeState = { status: "idle" };

/** One button: opening the link alone changes nothing, because mail scanners open links too. */
export function UnsubscribeForm({ token, maskedEmail }: { token: string; maskedEmail: string }) {
  const [state, formAction, isPending] = useActionState(unsubscribe, initialState);
  if (state.status === "done") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border-[1.5px] border-ok bg-surface p-5">
        <CircleCheck size={22} aria-hidden className="mt-0.5 flex-none text-ok" />
        <div className="flex flex-col gap-1">
          <span className="font-display text-h3 font-bold">Wypisane.</span>
          <span className="text-ink-2 text-pretty">
            Adres zniknął z listy i nie dostaniesz już ode mnie maili. Jeśli zmienisz zdanie,{" "}
            <Link href="/" className="underline">zapiszesz się ponownie na stronie</Link>.
          </span>
        </div>
      </div>
    );
  }
  return (
    <form action={formAction} className="flex flex-col items-start gap-4 rounded-lg border-[1.5px] border-ink bg-surface p-5">
      <p className="text-pretty">
        Wypisać <strong>{maskedEmail}</strong> z listy „Ściąga raz w tygodniu”? Adres zostanie usunięty.
      </p>
      <input type="hidden" name="token" value={token} />
      <button type="submit" disabled={isPending} className={buttonClass("primary", "student")}>
        {isPending ? "Wypisuję…" : "Wypisz mnie"}
      </button>
    </form>
  );
}
