"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HubPage, TabNav } from "@tg/contracts";
import { hours, lapTime, startTime, zoneName } from "@/format";
import { arrange, usePrefs } from "../prefs";
import { MenuItem, menuItems, type GameItem } from "./menu";
import { announceFocus, type FocusKey } from "./world";

/**
 * The game menu's title screen: the home page while the game frame shows (the classic home is hidden
 * then). A big menu on the left; a card on the right that changes with the highlighted item. On a phone the
 * card sits above the menu, a tap picks an item (a second tap opens it) and a swipe up or down moves through
 * the menu.
 */
export function GameHome({ page, nav }: { page: HubPage; nav: TabNav }) {
  const prefs = usePrefs();
  const items = menuItems(arrange(nav.sections, prefs), nav);
  const [sel, setSel] = useState<FocusKey>(items[0]?.key ?? "live");
  const selected = items.some((i) => i.key === sel) ? sel : (items[0]?.key ?? "live");
  useEffect(
    () => () => {
      announceFocus(null);
    },
    [],
  );
  const pick = (key: FocusKey) => {
    setSel(key);
    announceFocus(key);
  };
  const swipe = useVerticalSwipe((step) => {
    const at = Math.max(0, items.findIndex((i) => i.key === selected));
    const next = items[Math.min(items.length - 1, Math.max(0, at + step))];
    if (next) pick(next.key);
  });

  let n = 0;
  return (
    <div
      {...swipe}
      className="game-home only-game relative flex min-h-[100dvh] flex-col justify-end px-6 pt-24 pb-[calc(1.25rem+env(safe-area-inset-bottom))] lg:grid lg:grid lg:items-end short:grid short:grid-cols-[minmax(0,1fr)_minmax(15rem,21rem)] short:items-end short:gap-6 short:px-8 short:pt-16 short:pb-[calc(1rem+env(safe-area-inset-bottom))]"
    >
      <nav aria-label={`${nav.brand.name} menu`} className="@container relative z-10 order-2 flex flex-col items-start lg:order-none short:order-none">
        <p className="game-tagline mb-6 hidden font-mono text-xs tracking-[0.2em] text-muted uppercase lg:block">{page.brand.tagline}</p>
        {items.map((item, i) => (
          <MenuItem
            key={item.key}
            item={item}
            index={i}
            size="big"
            number={item.extra ? undefined : String(++n).padStart(2, "0")}
            on={item.key === selected}
            onSelect={() => setSel(item.key)}
          />
        ))}
      </nav>

      <div className="game-cards relative order-1 mb-6 max-w-[32rem] lg:max-w-none lg:order-none lg:mt-0 short:order-none short:mb-3">
        {items.map((item) => (
          <Card key={item.key} item={item} page={page} on={item.key === selected} />
        ))}
      </div>
    </div>
  );
}

function Card({ item, page, on }: { item: GameItem; page: HubPage; on: boolean }) {
  const body = cardBody(item, page);
  return (
    <section
      aria-hidden={!on}
      data-on={on}
      inert={!on}
      className={`game-card @container rounded-2xl border border-cream/15 bg-[rgba(15,16,19,.7)] p-5 backdrop-blur-xl lg:p-7 short:p-4 ${on ? "relative" : "absolute inset-x-0 bottom-0"}`}
    >
      <p className={`game-kicker font-mono text-xs tracking-[0.16em] uppercase ${body.green ? "text-green-400" : "text-racing"}`}>{body.kicker}</p>
      <h2 data-len={titleLength(body.title)} className="game-title font-display mt-2.5 text-[clamp(1.25rem,9cqi,2.5rem)] leading-none font-black">{body.title}</h2>
      <p className="game-text mt-3 line-clamp-2 text-sm leading-relaxed text-cream/75 lg:line-clamp-none">{body.text}</p>
      {body.extra}
      <div className="game-actions mt-4 flex flex-wrap gap-2.5">
        {body.join && (
          <a href={page.brand.joinUrl} target="_blank" rel="noopener noreferrer" className={primary}>
            Join the race
          </a>
        )}
        {!item.disabled && (
          <Link href={item.href} tabIndex={-1} className={body.join ? secondary : primary}>
            {body.open} <span className="keycap border-current text-current max-lg:hidden!">Enter</span>
          </Link>
        )}
      </div>
    </section>
  );
}

/** Long titles (a server's track name, say) step down a size or two so words don't break mid-way. */
const titleLength = (title: string) => (title.length > 20 ? "xl" : title.length > 12 ? "l" : undefined);

const primary = "inline-flex h-11 items-center gap-2.5 rounded-lg bg-racing px-4 font-extrabold text-ink transition hover:brightness-110 lg:h-12 lg:px-5";
const secondary =
  "inline-flex h-11 items-center gap-2.5 rounded-lg border border-cream/30 px-4 font-extrabold text-cream transition hover:border-racing hover:text-racing lg:h-12 lg:px-5";

/** A vertical swipe on a touch screen: up moves down the menu (step 1), down moves up it (step -1). */
function useVerticalSwipe(onStep: (step: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.touches[0];
      start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) * 1.5) onStep(dy < 0 ? 1 : -1);
    },
  };
}

type Body = { kicker: string; title: string; text: string; open: string; green?: boolean; join?: boolean; extra?: React.ReactNode };

function cardBody(item: GameItem, page: HubPage): Body {
  const { live, next, zone, records, drivers, brand } = page;
  const nextLine = next ? `Next: ${next.name}, ${startTime(next.at, page.zone)}.` : "Race nights get called on Discord.";
  switch (item.key) {
    case "live":
      return live
        ? {
            kicker: `On track · ${live.session}`,
            green: true,
            title: live.track,
            text: `${live.players} / ${live.maxPlayers} drivers on the server right now. ${nextLine}`,
            open: "Live timing",
            join: true,
          }
        : { kicker: "Server is off", title: "Nobody on track", text: nextLine, open: "Live timing", join: false };
    case "races":
      return next
        ? { kicker: "Next up", title: next.name, text: `${startTime(next.at, zone, true)} (${zoneName(zone)} time). Install the cars first, or Content Manager will say content is missing.`, open: "See the schedule" }
        : { kicker: "Schedule", title: "Called on Discord", text: "Race nights get called on Discord. The schedule shows every race mode and what to install.", open: "See the schedule" };
    case "leaderboard": {
      const top = records?.[0];
      const best = top?.records[0];
      return {
        kicker: top ? `Leaderboard · ${top.track}` : "Leaderboard",
        title: best ? `${best.name} · ${lapTime(best.ms)}` : "No laps yet",
        text: best ? "All-time fastest clean laps. Laps with a cut don't count." : "Be the first: join the server and set a clean lap.",
        open: "Open the board",
        join: !best,
      };
    }
    case "drivers": {
      const most = drivers?.[0];
      return {
        kicker: "Drivers",
        title: drivers ? `${drivers.length} ${drivers.length === 1 ? "has" : "have"} raced here` : "Drivers",
        text: most ? `Most time behind the wheel: ${most.name}, ${hours(most.driving)}.` : "Everyone who has driven on the server, most time first.",
        open: "Meet the grid",
      };
    }
    case "about":
      return {
        kicker: "About",
        title: brand.name,
        text: brand.tagline,
        open: "Read more",
        extra: page.avatars.length > 0 && (
          <div className="mt-4 flex">
            {page.avatars.slice(0, 8).map((a, i) => (
              <img key={a.name} src={a.src} alt={a.name} title={a.name} className={`h-10 w-10 rounded-full border-2 border-ink bg-white object-cover ${i ? "-ml-2.5" : ""}`} />
            ))}
          </div>
        ),
      };
    case "rc":
      return item.disabled
        ? { kicker: "Admin only", title: "Race control", text: `${brand.name}'s server is set up by its owner, so race control works on Team Gondal only.`, open: "Open" }
        : {
            kicker: "Admin only · shown to everyone for now",
            title: "Race control",
            text: "Start a race now, change the weekly schedule or set up a new race. Once sign-in exists, only admins will see this.",
            open: "Open race control",
          };
    case "settings":
      return { kicker: "Settings", title: "Make it yours", text: "Arrange the menu, hide what you don't use, pick a look, a colour and how much things move.", open: "Open settings" };
    default:
      return { kicker: "", title: item.label, text: "", open: "Open" };
  }
}
