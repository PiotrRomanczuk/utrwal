import Link from "next/link";
import { Flame } from "lucide-react";
import { BackHeader } from "@/features/student/headers";
import { DAYS, plural } from "@/lib/plural";

export function ReviewDone({ home, picker, streak }: { home: string; picker: string; streak: number }) {
  return (
    <>
      <BackHeader href={home} label="Strona główna" />
      <main className="mx-auto flex w-full max-w-[640px] flex-col gap-6 px-5 pb-14 pt-10">
        <div className="label-mono text-[0.8125rem]">Powtórka dnia</div>
        <h1 className="font-display text-h1 animate-enter font-extrabold tracking-[-0.025em] text-balance">Zrobione. Dobra robota!</h1>
        {streak > 0 ? (
          <div className="flex animate-enter items-center gap-3 rounded-lg border border-line bg-surface p-4">
            <Flame size={32} className="flex-none animate-celebrate text-hl-ink" aria-hidden />
            <div>
              <div className="font-display text-2xl font-extrabold">{plural(streak, DAYS)} z rzędu</div>
              <div className="text-ink-2">Wróć jutro, żeby nie przerwać serii.</div>
            </div>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2.5">
          <Link href={home} className="flex min-h-[52px] flex-[1_1_200px] items-center justify-center rounded-md bg-accent text-[1.0625rem] font-semibold text-accent-ink">
            Strona główna
          </Link>
          <Link href={picker} className="flex min-h-[52px] flex-[1_1_200px] items-center justify-center rounded-md border-[1.5px] border-line-strong bg-surface text-[1.0625rem] font-semibold">
            Więcej ćwiczeń
          </Link>
        </div>
      </main>
    </>
  );
}
