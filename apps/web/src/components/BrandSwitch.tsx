"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ApexG } from "./ApexG";
import { elite } from "@/lib/elite";
import { samePageOn, tabOf } from "@/lib/sections";

/**
 * Team Gondal's logo with Elite Automotive Club beside it as a quieter second choice.
 * Whichever brand you are not on is dimmed; hovering brings it back. Below tablet width both
 * names shorten the same way: "Gondal" and "Elite". Switching brand keeps the section you are on:
 * our Leaderboard goes to Elite's Leaderboard, a home page to the other home.
 */
export function BrandSwitch() {
  const path = usePathname();
  const onElite = tabOf(path) === "elite";
  const dim = "opacity-45 grayscale transition hover:opacity-100 hover:grayscale-0";

  const eliteInner = (
    <>
      <img src={elite.avatar} alt="" className="h-6 w-6 shrink-0 rounded-full border border-line bg-white object-cover" />
      <span className="font-display text-xs font-black whitespace-nowrap [font-stretch:110%] sm:text-sm">
        <span className="md:hidden">{elite.short}</span>
        <span className="hidden md:inline">{elite.name}</span>
      </span>
    </>
  );
  const eliteClass = `flex h-14 items-center gap-2 sm:h-16 ${onElite ? "" : dim}`;

  return (
    <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
      <Link href={samePageOn(path, "gondal")} aria-current={onElite ? undefined : "page"} className={`flex h-14 items-center gap-2.5 sm:h-16 sm:gap-3 ${onElite ? dim : ""}`}>
        <ApexG size={28} />
        <span className="font-display text-base font-black whitespace-nowrap sm:text-lg">
          <span className="hidden md:inline">Team </span>
          <span className="text-racing">Gondal</span>
        </span>
      </Link>
      <span className="h-6 w-px shrink-0 bg-line" aria-hidden="true" />
      {elite.external ? (
        <a href={elite.href} target="_blank" rel="noopener noreferrer" className={eliteClass} title={elite.name}>
          {eliteInner}
        </a>
      ) : (
        <Link href={samePageOn(path, "elite")} className={eliteClass} title={elite.name} aria-current={onElite ? "page" : undefined}>
          {eliteInner}
        </Link>
      )}
    </div>
  );
}
