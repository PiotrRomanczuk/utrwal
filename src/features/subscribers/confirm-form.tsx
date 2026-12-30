"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { TEST_HREF } from "@/features/landing/site";
import { confirm, type ConfirmState } from "./confirm";

const initialState: ConfirmState = { status: "idle" };

/** One button, like UnsubscribeForm: mail scanners open links, so opening alone must not confirm. */
export function ConfirmForm({ token, maskedEmail }: { token: string; maskedEmail: string }) {
  const [state, formAction, isPending] = useActionState(confirm, initialState);
  if (state.status === "done") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg border-[1.5px] border-ok bg-surface p-5">
        <CircleCheck size={22} aria-hidden className="mt-0.5 flex-none text-ok" />
        <div className="flex flex-col gap-1">
          <span className="font-display text-h3 font-bold">Gotowe, jesteś na liście.</span>
          <span className="text-ink-2 text-pretty">
            Pierwsza ściąga przyjdzie w niedzielę. Jeśli nie znasz jeszcze swojego poziomu,{" "}
            <Link href={TEST_HREF} className="underline">zrób test, 3 minuty</Link>, a słówka w mailu będą pod Ciebie.
          </span>
        </div>
      </div>
    );
  }
  if (state.status === "expired") return <ExpiredNote />;
  return (
    <form action={formAction} className="flex flex-col items-start gap-4 rounded-lg border-[1.5px] border-ink bg-surface p-5">
      <p className="text-pretty">
        Potwierdzasz zapis <strong>{maskedEmail}</strong> na „Ściągę tygodnia”? Jeden mail w niedzielę, wypis jednym
        kliknięciem w każdym mailu.
      </p>
      <input type="hidden" name="token" value={token} />
      <button type="submit" disabled={isPending} className={buttonClass("primary", "student")}>
        {isPending ? "Potwierdzam…" : "Potwierdzam"}
      </button>
    </form>
  );
}

export function ExpiredNote() {
  return (
    <p className="rounded-lg border-[1.5px] border-line bg-surface p-5 text-pretty">
      Ten link wygasł albo adresu nie ma już na liście. <Link href="/#sciaga" className="underline">Zapisz się jeszcze raz</Link>,
      a przyjdzie nowy link.
    </p>
  );
}
