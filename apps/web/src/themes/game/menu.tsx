"use client";

import Link from "next/link";
import { useRef } from "react";
import type { NavSection, TabNav } from "@tg/contracts";
import { announceFocus, type FocusKey } from "./world";

export type GameItem = {
  key: FocusKey;
  label: string;
  href: string;
  figure: string | null;
  /** Race control and Settings: smaller, below the sections. */
  extra: boolean;
  /** Race control on a tab that isn't ours to run. */
  disabled: boolean;
  admin: boolean;
};

/** The sections in the visitor's order, then Race control and Settings. */
export function menuItems(sections: NavSection[], nav: TabNav): GameItem[] {
  return [
    ...sections.map((s) => ({ key: s.key, label: s.label, href: s.href, figure: s.figure, extra: false, disabled: false, admin: false })),
    {
      key: "rc" as const,
      label: "Race control",
      href: nav.raceControl.href,
      figure: null,
      extra: true,
      disabled: !nav.raceControl.enabled,
      admin: true,
    },
    { key: "settings" as const, label: "Settings", href: "/settings", figure: null, extra: true, disabled: false, admin: false },
  ];
}

/**
 * One menu entry. "big" on the home screen (hovering it moves the world), "rail" beside a page.
 * data-game-item lets the arrow keys find it; data-on marks the current or highlighted one.
 * On a touch screen there is no hover, so the first tap on a big entry highlights it and the second opens it.
 */
export function MenuItem({
  item,
  on,
  size,
  index = 0,
  number,
  onSelect,
}: {
  item: GameItem;
  on: boolean;
  size: "big" | "rail";
  index?: number;
  number?: string;
  onSelect?: () => void;
}) {
  const big = size === "big";
  const first = item.key === "rc";
  // Whether it was already highlighted when the finger went down (focus highlights it before the click lands).
  const wasOn = useRef(on);
  const select = () => {
    onSelect?.();
    if (big) announceFocus(item.key);
  };
  const label = big ? (
    <span
      className={`game-label font-display leading-none font-black ${item.extra ? "text-[1.25rem]" : "text-[1.4rem]"}`}
    >
      {item.label}
    </span>
  ) : (
    <span className="font-display text-sm font-black whitespace-nowrap lg:text-base">{item.label}</span>
  );
  const badge = item.admin && (
    <span
      className={`inline-flex shrink-0 items-center gap-1 self-center rounded-full border border-cream/30 px-2 font-mono text-[10px] font-bold tracking-[0.12em] text-muted uppercase ${big ? "h-6" : "hidden h-5 lg:inline-flex"}`}
    >
      <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
      Admin
    </span>
  );
  const cls = big
    ? `game-item game-in relative flex items-center gap-3 py-1.5 outline-none short:py-1 sm:gap-5 ${
        on ? "translate-x-3 text-cream sm:translate-x-7" : "text-cream/50 hover:text-cream/80"
      } ${first ? "mt-3 lg:mt-6 short:mt-1" : ""}`
    : `game-item relative flex shrink-0 items-center gap-3 rounded px-3 py-2 lg:px-0 lg:py-2.5 ${on ? "text-racing" : "text-cream/70 hover:text-cream"} ${
        first ? "lg:mt-4" : ""
      }`;

  const inner = (
    <>
      {number && <span className={`game-num w-6 shrink-0 font-mono text-sm font-bold ${on ? "text-racing" : "text-muted"} ${big ? "" : "hidden lg:inline"}`}>{number}</span>}
      {item.disabled ? <span className="line-through decoration-racing decoration-2">{label}</span> : label}
      {badge}
      {big && item.figure && (
        <span
          className={`game-figure font-mono text-sm font-bold whitespace-nowrap text-racing transition max-lg:hidden ${on ? "opacity-100" : "-translate-x-3 opacity-0"}`}
        >
          {item.figure}
        </span>
      )}
      {big && on && !item.disabled && (
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center self-center rounded-full bg-racing text-xl font-black text-ink lg:hidden"
        >
          ›
        </span>
      )}
    </>
  );

  if (item.disabled) {
    return (
      <span
        data-game-item
        data-extra={item.extra || undefined}
        data-on={on}
        tabIndex={0}
        aria-disabled="true"
        title="Race control is for our own server only"
        onMouseEnter={select}
        onFocus={select}
        className={`${cls} cursor-not-allowed`}
        style={big ? { animationDelay: `${0.1 + index * 0.08}s` } : undefined}
      >
        {inner}
      </span>
    );
  }
  return (
    <Link
      href={item.href}
      data-game-item
      data-extra={item.extra || undefined}
      data-on={on}
      aria-current={!big && on ? "page" : undefined}
      onMouseEnter={select}
      onFocus={select}
      onPointerDown={(e) => {
        wasOn.current = on || e.pointerType === "mouse";
      }}
      onClick={(e) => {
        // detail 0: a keyboard Enter, which always opens.
        if (!big || wasOn.current || e.detail === 0) return;
        e.preventDefault();
        select();
        wasOn.current = true;
      }}
      className={cls}
      style={big ? { animationDelay: `${0.1 + index * 0.08}s` } : undefined}
    >
      {inner}
    </Link>
  );
}
