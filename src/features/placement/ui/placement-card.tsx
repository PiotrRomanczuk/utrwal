import Link from "next/link";
import { Gauge } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import type { SkillLevel } from "@/features/levels/levels";

/** Measured skills; the card disappears once both have a level, set by the test or by the teacher. */
export function needsPlacement(levels: readonly SkillLevel[]): boolean {
  return !(["grammar", "vocabulary"] as const).every((skill) => levels.some((entry) => entry.skill === skill));
}

/** Start page invite for a new student: three minutes, then the teacher knows where to begin. */
export function PlacementCard({ href }: { href: string }) {
  return (
    <section className="flex flex-col items-start gap-3 rounded-lg border-[1.5px] border-ink bg-hl px-5 py-5 text-hl-ink sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <Gauge size={24} className="mt-0.5 flex-none" aria-hidden />
        <div className="flex flex-col gap-1">
          <span className="font-display text-h2 font-bold">Sprawdź swój poziom</span>
          <span className="text-pretty">Krótki test: najwyżej 15 pytań, około 3 minut. Dzięki niemu lekcje zaczną się od właściwego miejsca.</span>
        </div>
      </div>
      <Link href={href} className={buttonClass("primary", "student", "flex-none")}>
        Zrób test
      </Link>
    </section>
  );
}
