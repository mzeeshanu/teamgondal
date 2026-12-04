"use client";

import Link from "next/link";
import type { ShellModel, NavSection, LiveSummary } from "@tg/contracts";
import { tabHome } from "@tg/contracts/routes";
import { SectionIcon, TabMark, TabSwitch, Tools, useNav } from "../shared";

/**
 * Steering dock: a slim top bar for the brands and tools, and a steering wheel dock at the bottom.
 * Shift lights fill with drivers on the server, the centre LCD is Drive (live timing), and the other four sections
 * sit either side like wheel buttons. On phones the dock spans the bottom edge.
 */
export function DockShell({ shell }: { shell: ShellModel }) {
  const { nav, tab, path, active } = useNav(shell);
  const bySection = Object.fromEntries(nav.sections.map((s) => [s.key, s])) as Record<NavSection["key"], NavSection>;
  const button = (s: NavSection) => <DockButton key={s.key} section={s} current={active === s.key} />;

  return (
    <>
      <header className="only-dock sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-ink/90 px-4 backdrop-blur md:px-8 xl:px-12">
        <div className="flex min-w-0 items-center gap-1">
          <TabSwitch
            shell={shell}
            path={path}
            here={tab}
            render={(n, current) => (
              <span
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 transition ${
                  current ? "text-cream" : "text-muted opacity-50 grayscale hover:opacity-100 hover:grayscale-0"
                }`}
              >
                <TabMark nav={n} size={24} />
                <span className={`font-display text-sm font-black whitespace-nowrap [font-stretch:110%] ${current ? "" : "hidden sm:inline"}`}>
                  <span className="xl:hidden">{n.brand.key === "gondal" ? "Gondal" : n.brand.short}</span>
                  <span className="hidden xl:inline">{n.brand.name}</span>
                </span>
              </span>
            )}
          />
        </div>
        <Tools nav={nav} path={path} />
      </header>

      <nav
        aria-label={`${nav.brand.name} sections`}
        className="only-dock fixed inset-x-0 bottom-0 z-30 border-t border-line bg-panel/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_rgba(0,0,0,.45)] backdrop-blur sm:inset-x-auto sm:bottom-4 sm:left-1/2 sm:-translate-x-1/2 sm:rounded-2xl sm:border sm:pb-0"
      >
        <ShiftLights live={nav.live} />
        <div className="grid grid-cols-5 items-stretch sm:flex">
          <Link
            href={tabHome(tab)}
            className="sr-only focus:not-sr-only focus:absolute focus:-top-10 focus:left-2 focus:rounded focus:bg-racing focus:px-3 focus:py-1 focus:text-ink"
          >
            Home
          </Link>
          {button(bySection.leaderboard)}
          {button(bySection.races)}
          <Lcd section={bySection.live} live={nav.live} current={active === "live"} />
          {button(bySection.drivers)}
          {button(bySection.about)}
        </div>
      </nav>
    </>
  );
}

function DockButton({ section, current }: { section: NavSection; current: boolean }) {
  return (
    <Link
      href={section.href}
      aria-current={current ? "page" : undefined}
      title={section.figure ? `${section.label} · ${section.figure}` : section.label}
      className={`relative flex flex-col items-center justify-center gap-1 px-2 py-2.5 transition sm:w-[5.5rem] ${
        current ? "text-racing" : "text-muted hover:text-cream"
      }`}
    >
      {current && <span className="absolute inset-x-4 top-0 h-0.5 rounded bg-racing" aria-hidden="true" />}
      <SectionIcon k={section.key} />
      <span className="max-w-full truncate font-mono text-[9px] font-bold uppercase sm:text-[10px] sm:tracking-wider">{section.label}</span>
    </Link>
  );
}

/** The wheel's centre display: drivers on the server, and the way into Live. */
function Lcd({ section, live, current }: { section: NavSection; live: LiveSummary | null; current: boolean }) {
  return (
    <Link
      href={section.href}
      aria-current={current ? "page" : undefined}
      aria-label={live ? `${section.label}: ${live.players} of ${live.maxPlayers} drivers on ${live.track}` : `${section.label}: server is off`}
      className="flex items-center justify-center px-1 py-2 sm:px-3"
    >
      <span
        className={`flex min-w-[4.5rem] flex-col items-center rounded-md border bg-ink px-2 py-1 font-mono sm:min-w-[6.5rem] ${
          current ? "border-racing shadow-[0_0_14px_rgba(255,209,0,.35)]" : "border-line"
        }`}
      >
        <span className={`text-base leading-tight font-bold tabular-nums sm:text-lg ${live ? "text-racing" : "text-muted"}`}>
          {live ? `${live.players}/${live.maxPlayers}` : "OFF"}
        </span>
        <span className="text-[9px] tracking-[0.2em] text-muted uppercase">{section.label}</span>
      </span>
    </Link>
  );
}

/** Ten lights that fill with drivers: green, then yellow, then red as the grid gets full. */
function ShiftLights({ live }: { live: LiveSummary | null }) {
  const lit = live && live.maxPlayers > 0 ? Math.ceil((live.players / live.maxPlayers) * 10) : 0;
  const colour = (i: number) => (i < 4 ? "bg-green-500 shadow-green-500" : i < 7 ? "bg-racing shadow-racing" : "bg-red-500 shadow-red-500");
  return (
    <div className="flex justify-center gap-1.5 pt-2" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={`h-1.5 w-4 rounded-full sm:w-5 ${i < lit ? `${colour(i)} shadow-[0_0_6px]` : "bg-line"}`} />
      ))}
    </div>
  );
}
