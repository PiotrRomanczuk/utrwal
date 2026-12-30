import Link from "next/link";
import type { Cta } from "./site";

/** Sticky main action on phones; hidden from tablet width, where the header shows the button. */
export function MobileCta({ cta, phone }: { cta: Cta; phone?: { href: string; display: string } }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-line bg-surface px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:hidden">
      <Link href={cta.href} className="flex min-h-12 flex-1 items-center justify-center rounded-md bg-accent font-semibold text-accent-ink">
        {cta.label}
      </Link>
      {phone ? (
        <a
          href={phone.href}
          aria-label={`Zadzwoń: ${phone.display}`}
          className="flex min-h-12 items-center justify-center rounded-md border-[1.5px] border-line-strong px-4 font-semibold"
        >
          Zadzwoń
        </a>
      ) : null}
    </div>
  );
}
