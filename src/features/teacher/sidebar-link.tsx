"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { href: string; label: string; meta?: string; isExact?: boolean };

export function SidebarLink({ href, label, meta, isExact = false }: Props) {
  const pathname = usePathname();
  const isActive = isExact ? pathname === href : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`flex min-h-10 items-center justify-between gap-2 rounded-[6px] px-2.5 ${
        isActive ? "bg-accent-soft font-semibold text-ink" : "text-ink-2"
      }`}
    >
      {label}
      {meta ? <span className="font-mono text-xs font-normal text-ink-2">{meta}</span> : null}
    </Link>
  );
}
