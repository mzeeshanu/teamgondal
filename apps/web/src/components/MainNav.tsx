"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { elite } from "@/lib/elite";
import { site } from "@/lib/site";

/** Site menu: ours, or Elite's own on their pages. On phones it sits on its own row and scrolls sideways. */
export function MainNav() {
  const path = usePathname();
  const onElite = path.startsWith("/elite");
  const items = onElite ? elite.nav : site.nav;
  return (
    <nav
      aria-label={onElite ? elite.name : "Main"}
      className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-3 pb-2 text-sm font-semibold [scrollbar-width:none] lg:mx-0 lg:w-auto lg:overflow-visible lg:px-0 lg:pb-0"
    >
      {items.map((item) => {
        const current = path === item.href || path.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap px-3 py-2 lg:py-5 ${
              current ? "text-cream shadow-[inset_0_-2px_0_var(--color-racing)]" : "text-muted hover:text-cream"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
