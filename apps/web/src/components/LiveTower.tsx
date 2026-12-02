"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { LiveFeed } from "@/lib/liveTiming";

type Props = {
  /** Server status from the page render, shown until (or instead of) the live feed. */
  status: { track: string; session: string; players: number; maxPlayers: number } | null;
  next: { name: string; when: string } | null;
};

const POLL_MS = 5000;

/** Compact timing tower for the home page hero: the top four on track, or server status when it is quiet. */
export function LiveTower({ status, next }: Props) {
  const [feed, setFeed] = useState<LiveFeed | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/live", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as LiveFeed;
        if (alive) setFeed(data);
      } catch {
        /* keep the last good view */
      }
    };
    load();
    const poll = window.setInterval(load, POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(poll);
    };
  }, []);

  const session = feed?.session ?? null;
  const drivers = (feed?.players ?? [])
    .filter((p) => p.status !== "gone")
    .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
    .slice(0, 4);
  const online = feed ? feed.online : status !== null;
  const type = session?.type ?? status?.session;
  const track = session?.trackName ?? status?.track;
  const count = session ? `${session.clients} / ${session.slots}` : status ? `${status.players} / ${status.maxPlayers}` : null;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-panel/85 font-mono text-[13px] backdrop-blur">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 text-[11px] tracking-widest uppercase">
        {online ? (
          <span className="flex shrink-0 items-center gap-2 font-bold whitespace-nowrap text-green-400">
            <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_10px] shadow-green-500" aria-hidden="true" />
            {drivers.length > 0 ? "Live" : "Online"}
            {type ? ` · ${type}` : ""}
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-2 font-bold whitespace-nowrap text-muted">
            <span className="h-2 w-2 rounded-full bg-muted" aria-hidden="true" />
            Offline
          </span>
        )}
        <span className="min-w-0 truncate text-right text-muted">
          {track}
          {feed?.race && feed.leaderLaps && session?.laps ? ` · Lap ${feed.leaderLaps}/${session.laps}` : ""}
        </span>
      </div>

      {drivers.length > 0 ? (
        <ol>
          {drivers.map((p, i) => (
            <li
              key={p.id}
              className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-4 py-2.5"
            >
              <span className={i === 0 ? "text-racing" : "text-muted"}>P{p.position ?? i + 1}</span>
              <span className="truncate text-cream">{p.name}</span>
              <span className={p.bestState === "session" ? "text-purple-400" : "text-muted"}>
                {(i > 0 && feed?.race ? p.gap : p.bestLap) || "—"}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <dl>
          {[
            { label: "Track", value: track ?? "Between sessions" },
            { label: "Session", value: online ? (type ?? "Open lobby") : "Server is off" },
            { label: "Next race", value: next ? `${next.name}, ${next.when}` : "Called on Discord" },
          ].map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 border-b border-line px-4 py-2.5"
            >
              <dt className="text-[11px] tracking-widest text-muted uppercase">{row.label}</dt>
              <dd className="truncate font-sans font-semibold text-cream">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex items-center justify-between px-4 py-3 text-[11px] tracking-wider uppercase">
        <span className="text-muted">{count ? `${count} drivers` : "Assetto Corsa"}</span>
        <Link href="/live" className="font-bold text-racing hover:underline">
          Live timing →
        </Link>
      </div>
    </div>
  );
}
