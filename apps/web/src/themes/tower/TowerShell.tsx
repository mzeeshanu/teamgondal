"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ShellModel } from "@tg/contracts";
import { tabHome } from "@tg/contracts/routes";
import { arrange, usePrefs } from "../prefs";
import { LiveDot, SectionIcon, TabMark, TabSwitch, Tools, useNav } from "../shared";

/**
 * Timing tower: the menu as a timing board down the left. Each section is a row (P1 to P5) with a
 * live figure, like positions and gaps. Below laptop width it folds into a top bar with a drawer.
 */
export function TowerShell({ shell }: { shell: ShellModel }) {
  const view = useNav(shell);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [view.path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <aside
        aria-label="Site"
        className="only-tower fixed inset-y-0 left-0 z-30 hidden w-[280px] flex-col overflow-y-auto border-r border-line bg-panel lg:flex"
      >
        <Rail shell={shell} view={view} />
      </aside>

      <header className="only-tower sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-ink/90 px-4 backdrop-blur md:px-8 lg:hidden">
        <Link href={tabHome(view.tab)} className="flex min-w-0 items-center gap-2.5">
          <TabMark nav={view.nav} size={28} />
          <span className="font-display truncate text-base font-black">{view.nav.brand.short}</span>
        </Link>
        <div className="ml-auto">
          <Tools nav={view.nav} path={view.path} labels={false} />
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="tower-drawer"
          aria-label="Timing menu"
          className="inline-flex h-10 items-center gap-2 rounded-md border border-cream/25 bg-panel px-3 font-mono text-xs font-bold tracking-widest uppercase hover:border-racing"
        >
          <span className="flex flex-col gap-1" aria-hidden="true">
            <span className="h-0.5 w-4 bg-racing" />
            <span className="h-0.5 w-4 bg-cream" />
            <span className="h-0.5 w-4 bg-cream" />
          </span>
          <span className="hidden sm:inline">Timing</span>
        </button>
      </header>

      {open && (
        <div className="only-tower fixed inset-0 z-40 lg:hidden" id="tower-drawer">
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/60" />
          <aside aria-label="Site" className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col overflow-y-auto border-r border-line bg-panel">
            <Rail shell={shell} view={view} />
          </aside>
        </div>
      )}
    </>
  );
}

function Rail({ shell, view }: { shell: ShellModel; view: ReturnType<typeof useNav> }) {
  const { nav, tab, path, active, isHome } = view;
  const prefs = usePrefs();
  const row = "grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-2 border-l-[3px] py-2.5 pr-4 pl-[calc(1rem-3px)]";
  return (
    <>
      <div className="flex flex-col gap-1 border-b border-line p-3">
        <TabSwitch
          shell={shell}
          path={path}
          here={tab}
          render={(n, current) => (
            <span
              className={`flex items-center gap-3 rounded-md px-2 py-2 transition ${
                current ? "bg-ink text-cream" : "text-muted opacity-60 grayscale hover:opacity-100 hover:grayscale-0"
              }`}
            >
              <TabMark nav={n} size={26} />
              <span className="font-display min-w-0 truncate text-sm font-black [font-stretch:110%]">{n.brand.name}</span>
              {current && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-racing" aria-hidden="true" />}
            </span>
          )}
        />
        <Tools nav={nav} path={path} labels={false} />
      </div>

      <div className="flex items-center justify-between px-4 pt-4 pb-2 font-mono text-[10px] tracking-[0.18em] text-muted uppercase">
        <span>Timing · {nav.brand.short}</span>
        <span>Gap</span>
      </div>
      <nav aria-label={`${nav.brand.name} sections`}>
        <ol className="font-mono text-sm">
          <li>
            <Link
              href={tabHome(tab)}
              aria-current={isHome ? "page" : undefined}
              className={`${row} ${isHome ? "border-racing bg-ink text-cream" : "border-transparent text-muted hover:bg-ink/60 hover:text-cream"}`}
            >
              <SectionIcon k="home" className={`h-4 w-4 ${isHome ? "text-racing" : ""}`} />
              <span className="font-sans font-semibold">Home</span>
              <span />
            </Link>
          </li>
          {arrange(nav.sections, prefs).map((s, i) => {
            const current = active === s.key;
            return (
              <li key={s.key}>
                <Link
                  href={s.href}
                  aria-current={current ? "page" : undefined}
                  className={`${row} ${current ? "border-racing bg-ink text-cream" : "border-transparent text-cream/85 hover:bg-ink/60 hover:text-cream"}`}
                >
                  <span className={`font-bold ${current ? "text-racing" : "text-muted"}`}>P{i + 1}</span>
                  <span className="truncate font-sans font-semibold">{s.label}</span>
                  <span className={`text-xs ${current ? "text-racing" : "text-muted"}`}>{s.figure ?? ""}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="mt-auto flex flex-col gap-3 p-4">
        <div className="rounded-lg border border-line bg-ink p-3">
          <p className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.16em] uppercase">
            <LiveDot on={!!nav.live} />
            <span className={nav.live ? "text-green-400" : "text-muted"}>{nav.live ? `On track · ${nav.live.session}` : "Server is off"}</span>
          </p>
          {nav.live && (
            <>
              <p className="mt-1.5 truncate text-sm font-semibold">{nav.live.track}</p>
              <p className="font-mono text-xs text-muted">
                {nav.live.players} / {nav.live.maxPlayers} drivers
              </p>
            </>
          )}
          <a
            href={nav.brand.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 block rounded-md bg-racing py-2 text-center text-sm font-bold text-ink hover:brightness-110"
          >
            Join the race
          </a>
        </div>
      </div>
    </>
  );
}
