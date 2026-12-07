"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { ShellModel, Tab } from "@tg/contracts";
import { samePageOn, sectionHref, tabHome } from "@tg/contracts/routes";
import { ClipReel } from "@/components/ClipReel";
import { arrange, usePrefs } from "../prefs";
import { LiveDot, TabMark, TabSwitch, useNav } from "../shared";
import { ThemeButton, ThemeIcon } from "../ThemeButton";
import { MenuItem, menuItems } from "./menu";
import { shots, useAnnouncedFocus, useSystemCalm, type FocusKey } from "./world";

/**
 * Game menu: the track is a world that stays behind every page and only moves. The home page is a
 * title screen with a big menu (GameHome); every other page slides in as a panel with the menu as a
 * small rail beside it. Arrow keys move through the menu, Enter opens, Esc goes back, Q and E switch
 * tabs.
 */
export function GameShell({ shell }: { shell: ShellModel }) {
  const view = useNav(shell);
  const { nav, tab, path, active, isHome } = view;
  const prefs = usePrefs();
  const items = menuItems(arrange(nav.sections, prefs), nav);
  const hovered = useAnnouncedFocus();
  const here: FocusKey = active ?? (path === "/race-control" ? "rc" : path === "/settings" ? "settings" : "other");
  const focus: FocusKey = isHome ? (hovered ?? items[0]?.key ?? "other") : here;
  const current = items.find((i) => i.key === here);
  useKeys(shell, tab, path, isHome);
  useTabSwipe(shell, tab, path, isHome);
  const rail = useRef<HTMLElement>(null);
  // On a phone the rail scrolls sideways: bring the page you're on into view.
  useEffect(() => {
    rail.current?.querySelector<HTMLElement>('[data-on="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);

  return (
    <div className="only-game">
      <World shell={shell} tab={tab} focus={focus} open={!isHome} labels={items.map((i) => ({ key: i.key, label: i.label }))} />

      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 bg-gradient-to-b from-ink/85 to-transparent px-4 lg:gap-6 lg:px-12">
        <Link href={tabHome(tab)} aria-label={isHome ? undefined : "Back to the menu"} className="flex min-w-0 items-center gap-2 lg:gap-3">
          {!isHome && (
            <span aria-hidden="true" className="text-2xl leading-none font-black text-cream lg:hidden">
              ‹
            </span>
          )}
          <TabMark nav={nav} size={30} />
          <span className="font-display hidden truncate text-lg font-black sm:inline">{nav.brand.name}</span>
        </Link>
        <div className="flex gap-0.5 rounded-md border border-cream/20 bg-ink/60 p-0.5 backdrop-blur">
          <TabSwitch
            shell={shell}
            path={path}
            here={tab}
            render={(n, on) => (
              <span
                className={`flex h-8 items-center gap-2 rounded px-3 text-sm font-bold transition ${on ? "bg-racing text-ink" : "text-muted hover:text-cream"}`}
              >
                {n.brand.key === "gondal" ? "Gondal" : n.brand.short}
              </span>
            )}
          />
        </div>
        <p className="ml-auto hidden min-w-0 shrink-[4] items-center gap-2 text-sm font-bold md:flex">
          <LiveDot on={!!nav.live} />
          {nav.live ? (
            // A long track name shortens first; the player count always shows.
            <span className="flex min-w-0 gap-1.5 whitespace-nowrap text-green-400">
              Server live · <span className="truncate">{nav.live.track}</span> · {nav.live.players} / {nav.live.maxPlayers}
            </span>
          ) : (
            <span className="text-muted">Server is off</span>
          )}
        </p>
        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <Link href={`${sectionHref(tab, "about")}#socials`} className={tool.replace("inline-flex", "hidden sm:inline-flex")}>
            Socials
          </Link>
          <ThemeButton className={`${tool} gap-2`} label="Theme">
            <ThemeIcon className="h-4 w-4" />
          </ThemeButton>
        </div>
      </header>

      {!isHome && (
        <nav
          ref={rail}
          aria-label={`${nav.brand.name} menu`}
          className="game-rail fixed inset-x-0 bottom-0 z-20 flex gap-1 overflow-x-auto border-t border-line bg-ink/90 px-3 pt-1.5 pb-[calc(.375rem+env(safe-area-inset-bottom))] backdrop-blur [scrollbar-width:none] lg:inset-x-auto lg:top-24 lg:bottom-auto lg:left-10 lg:w-56 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
        >
          {items.map((item) => (
            <MenuItem key={item.key} item={item} on={item.key === here} size="rail" />
          ))}
        </nav>
      )}

      <footer className="fixed inset-x-0 bottom-0 z-30 hidden h-12 items-center gap-6 border-t border-cream/10 bg-gradient-to-t from-ink/90 to-transparent px-12 text-[13px] font-semibold text-muted lg:flex">
        <Hint keys={["↑", "↓"]}>Choose</Hint>
        <Hint keys={["Enter"]}>Open</Hint>
        {!isHome && <Hint keys={["Esc"]}>Back</Hint>}
        <Hint keys={["Q", "E"]}>Switch tab</Hint>
        <span className="ml-auto font-mono text-xs tracking-[0.14em] uppercase">{isHome ? "Main menu" : `Menu ▸ ${current?.label ?? "Page"}`}</span>
      </footer>
    </div>
  );
}

const tool =
  "inline-flex h-10 items-center rounded-md border border-cream/25 bg-ink/60 px-3 text-sm font-semibold text-cream backdrop-blur transition hover:border-racing hover:text-racing";

function Hint({ keys, children }: { keys: string[]; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      {keys.map((k) => (
        <span key={k} className="keycap">
          {k}
        </span>
      ))}
      {children}
    </span>
  );
}

/** The tab's clips (a still photo when motion is calmed), streaks and the focused item's name in outline. Fixed behind everything. */
function World({
  shell,
  tab,
  focus,
  open,
  labels,
}: {
  shell: ShellModel;
  tab: Tab;
  focus: FocusKey;
  open: boolean;
  labels: { key: FocusKey; label: string }[];
}) {
  const prefs = usePrefs();
  const systemCalm = useSystemCalm();
  const calm = prefs.motion !== "full" || systemCalm;
  const shot = shots[focus];
  const scale = calm ? 1.06 : shot.scale + (open ? 0.14 : 0);
  const transform = calm ? `scale(${scale})` : `scale(${scale}) translate(${shot.x}%, ${shot.y}%)`;
  return (
    <div aria-hidden="true" data-open={open} className="game-world fixed inset-0 z-0 overflow-hidden bg-ink">
      <div className="world-drift">
        {(["gondal", "elite"] as const).map((t) => {
          const { brand } = shell.tabs[t];
          // Older BFFs (mid-deploy) send no clips: show the poster.
          const clips = shell.tabs[t].clips ?? [];
          const style = { transform };
          const on = t === tab;
          if (clips.length > 0)
            return (
              <div key={t} className="world-bg" data-on={on} style={style}>
                <ClipReel clips={clips} active={on} still={calm} />
              </div>
            );
          return brand.poster ? (
            <div key={t} className="world-bg" data-on={on} style={{ ...style, backgroundImage: `url(/clips/${brand.poster}.jpg)` }} />
          ) : null;
        })}
      </div>
      {/* Phones: dark at the top (header) and bottom (card and menu), the clip clear in between. Wide: dark on the menu's side. */}
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,13,15,.75)_0%,rgba(12,13,15,.05)_22%,rgba(12,13,15,.15)_42%,rgba(12,13,15,.94)_78%)] lg:bg-[linear-gradient(90deg,rgba(12,13,15,.95)_0%,rgba(12,13,15,.7)_34%,rgba(12,13,15,.18)_68%,rgba(12,13,15,.55)_100%),linear-gradient(0deg,rgba(12,13,15,.92)_0%,transparent_34%),linear-gradient(180deg,rgba(12,13,15,.8)_0%,transparent_18%)]" />
      <div className="world-streak" style={{ top: "20%" }} />
      <div className="world-streak" style={{ top: "50%", width: "18rem", animationDelay: "1.3s" }} />
      <div className="world-streak" style={{ top: "76%", width: "32rem", animationDelay: "2.4s" }} />
      {/* The highlighted item's name in outline. On a phone it stays behind a page too, above the panel. */}
      {labels.map((l) => (
        <span key={l.key} className="world-ghost font-display font-black" data-on={l.key === focus}>
          {l.label}
        </span>
      ))}
    </div>
  );
}

/** On a phone's home screen, a sideways swipe switches tabs: left brings Elite in from the right. */
function useTabSwipe(shell: ShellModel, tab: Tab, path: string, isHome: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!isHome) return;
    let start: { x: number; y: number } | null = null;
    const down = (e: TouchEvent) => {
      start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    };
    const up = (e: TouchEvent) => {
      if (!start || document.documentElement.dataset.frame !== "game") return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const to: Tab = dx < 0 ? "elite" : "gondal";
      if (to === tab || shell.tabs[to].external) return;
      router.push(samePageOn(path, to));
    };
    window.addEventListener("touchstart", down, { passive: true });
    window.addEventListener("touchend", up, { passive: true });
    return () => {
      window.removeEventListener("touchstart", down);
      window.removeEventListener("touchend", up);
    };
  }, [router, shell, tab, path, isHome]);
}

/** Keyboard control, only while the game frame is the one showing. */
function useKeys(shell: ShellModel, tab: Tab, path: string, isHome: boolean) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.documentElement.dataset.frame !== "game") return;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true'], dialog")) return;

      const items = [...document.querySelectorAll<HTMLElement>("[data-game-item]")].filter((el) => el.offsetParent !== null);
      const at = items.indexOf(document.activeElement as HTMLElement);

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        // On a page, arrows scroll it until the visitor is in the menu.
        if (!isHome && at < 0) return;
        if (items.length === 0) return;
        e.preventDefault();
        const start = at >= 0 ? at : Math.max(0, items.findIndex((el) => el.dataset.on === "true"));
        const next = at < 0 ? start : (start + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items[next].focus();
      } else if (e.key === "Escape" && !isHome) {
        e.preventDefault();
        router.push(tabHome(tab));
      } else if (e.key === "q" || e.key === "Q" || e.key === "e" || e.key === "E") {
        const to: Tab = e.key.toLowerCase() === "q" ? "gondal" : "elite";
        if (to === tab || shell.tabs[to].external) return;
        e.preventDefault();
        router.push(samePageOn(path, to));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, shell, tab, path, isHome]);
}
