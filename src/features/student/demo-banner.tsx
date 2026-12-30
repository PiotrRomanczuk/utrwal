import Link from "next/link";
import { SIGNUP_HREF } from "@/features/landing/site";

/** Shown on every page of the public demo student. */
export function DemoBanner() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 bg-ink px-5 py-2.5 text-small text-bg">
      <span>
        <strong className="font-semibold">Konto pokazowe.</strong> Tak wygląda strona ucznia. Klikaj śmiało, nic się
        nie zapisuje.
      </span>
      <span className="flex gap-4 font-medium">
        <Link className="underline underline-offset-4" href="/">
          ← Strona główna
        </Link>
        <Link className="underline underline-offset-4" href={SIGNUP_HREF}>
          Zapisz się na lekcje
        </Link>
      </span>
    </div>
  );
}
