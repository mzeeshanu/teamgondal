"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import type { LiveEvent, LiveFeed, LivePlayer, LiveState } from "@/lib/liveTiming";

const POLL_MS = 1000;

/** Live timing, track map and session feed for our Assetto Corsa server, refreshed every second. */
export function LiveTiming({ joinUrl }: { joinUrl: string }) {
  const [data, setData] = useState<LiveFeed | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [lost, setLost] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [selected, setSelected] = useState<number | null>(null);
  const [showNames, setShowNames] = useState(true);
  const [mapSize, setMapSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/live", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const feed = (await res.json()) as LiveFeed;
        if (!alive) return;
        setData(feed);
        setFetchedAt(Date.now());
        setLost(false);
      } catch {
        if (alive) setLost(true);
      }
    };
    load();
    const poll = window.setInterval(load, POLL_MS);
    const clock = window.setInterval(() => setNow(Date.now()), 250);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      window.clearInterval(poll);
      window.clearInterval(clock);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const session = data?.session ?? null;
  const players = data?.players ?? [];
  const onMap = players.filter((p) => p.onMap);
  const unit = data?.speedUnit || "km/h";
  const trackKey = data?.trackKey ?? "";

  // Map coordinates are pixels on the panel's map image.
  const mw = mapSize?.w || data?.map?.width || 1;
  const mh = mapSize?.h || data?.map?.height || 1;
  const at = (x: number, y: number) => ({
    left: `${Math.max(0, Math.min(100, (x / mw) * 100))}%`,
    top: `${Math.max(0, Math.min(100, (y / mh) * 100))}%`,
  });

  const sinceFetch = fetchedAt ? Math.max(0, Math.round((now - fetchedAt) / 1000)) : 0;
  const status = !data ? "Connecting" : !data.running ? "Offline" : !data.online ? "Starting" : lost ? "Reconnecting" : "Live";

  return (
    <div className="space-y-6">
      {data?.countdown && data.countdown.left > 0 && (
        <div className="rounded-xl border border-racing bg-racing/10 p-4 text-center font-display text-2xl font-black italic text-racing">
          Race starts in {Math.ceil(data.countdown.left / 1000)}
        </div>
      )}

      {/* Session header */}
      <section className="overflow-hidden rounded-2xl border border-line bg-panel">
        <div className={`h-1.5 ${sessionBar(session?.type)}`} aria-hidden="true" />
        <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto_1.2fr] md:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest">
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  status === "Live" ? "animate-pulse bg-green-500" : status === "Offline" ? "bg-muted" : "bg-amber-400"
                }`}
                aria-hidden="true"
              />
              <span className={status === "Live" ? "text-green-400" : "text-muted"}>{status}</span>
              {session && (
                <span className={`rounded px-2 py-0.5 text-[10px] text-white ${sessionChip(session.type)}`}>{session.type}</span>
              )}
            </p>
            <h2 className="font-display mt-2 text-3xl font-black italic leading-tight">
              {session?.trackName || data?.trackName || "Assetto Corsa server"}
            </h2>
            <p className="mt-1 text-muted">
              {session ? `${session.clients} / ${session.slots} drivers` : data?.running ? "Waiting for the session" : "The server is stopped"}
            </p>
          </div>

          <div className="text-center md:px-6">
            <p className="text-xs font-bold uppercase tracking-widest text-muted">{clockLabel(data)}</p>
            <p className={`font-display text-5xl font-black tabular-nums ${clockColour(data, sinceFetch)}`}>
              {clock(data, sinceFetch)}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            <Fact label="Length" value={lengthText(data?.trackLength)} />
            <Fact label="Weather" value={session?.weatherName || "—"} />
            <Fact label="Air / road" value={session ? `${Math.round(session.ambient)} °C / ${Math.round(session.road)} °C` : "—"} />
            <Fact label="Time" value={session?.timeOfDay || "—"} />
            <Fact label="Grip" value={session ? `${session.grip} %` : "—"} />
            <Fact label="Best lap" value={data?.bestLap ? `${data.bestLap} · ${data.bestBy}` : "—"} />
          </dl>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        {/* Timing */}
        <section className="min-w-0 rounded-2xl border border-line bg-panel">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="font-display text-xl font-extrabold">Timing</h2>
            <ul className="flex flex-wrap gap-3 text-xs text-muted">
              <Legend className="bg-fuchsia-600" label="Fastest" />
              <Legend className="bg-emerald-600" label="Personal best" />
              <Legend className="bg-amber-500" label="Cut" />
            </ul>
          </header>
          {players.length === 0 ? (
            <div className="flex flex-col items-start gap-4 p-6">
              <p className="text-muted">
                {data?.running === false ? "The server is stopped." : "Nobody is driving right now. Be the first on track."}
              </p>
              <a
                href={joinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md bg-racing px-5 py-2.5 font-bold text-ink hover:bg-yellow-300"
              >
                Join in Content Manager
              </a>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-left text-xs uppercase tracking-widest text-muted">
                  <tr>
                    <th className="px-4 py-3">Pos</th>
                    <th className="px-2 py-3">Driver</th>
                    <th className="px-2 py-3 text-right">Laps</th>
                    <th className="px-2 py-3 text-right">Best</th>
                    <th className="px-2 py-3 text-right">Gap</th>
                    <th className="px-2 py-3 text-right">Last</th>
                    <th className="px-2 py-3 text-right">S1</th>
                    <th className="px-2 py-3 text-right">S2</th>
                    <th className="px-2 py-3 text-right">S3</th>
                    <th className="px-4 py-3 text-right">Speed</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((p) => (
                    <PlayerRow
                      key={`${p.id}-${p.name}`}
                      p={p}
                      unit={unit}
                      race={!!data?.race}
                      selected={selected === p.id}
                      onSelect={() => setSelected(selected === p.id ? null : p.id)}
                    />
                  ))}
                </tbody>
              </table>
              <p className="px-4 py-3 text-xs text-muted">
                Best sectors: {(data?.bestSectors ?? []).map((s, k) => `S${k + 1} ${s || "—"}`).join(" · ")}
              </p>
            </div>
          )}
        </section>

        {/* Track map */}
        <section className="rounded-2xl border border-line bg-panel xl:sticky xl:top-20 xl:self-start">
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-xl font-extrabold">Track map</h2>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={showNames} onChange={(e) => setShowNames(e.target.checked)} className="accent-racing" />
              Names
            </label>
          </header>
          <div className="p-4">
            {trackKey ? (
              <div className="relative mx-auto w-full">
                <img
                  src={`/api/live/map?t=${encodeURIComponent(trackKey)}`}
                  alt={`Map of ${session?.trackName ?? "the track"}`}
                  className="block w-full opacity-90"
                  onLoad={(e) => setMapSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                />
                {(data?.collisions ?? []).map((c, i) => (
                  <span
                    key={`c${i}`}
                    className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${c.car ? "bg-red-500" : "bg-amber-400"}`}
                    style={{ ...at(c.x, c.y), opacity: Math.max(0.25, 1 - c.ago / 600) }}
                    aria-hidden="true"
                  />
                ))}
                {onMap.map((p) => (
                  <button
                    key={`m${p.id}`}
                    type="button"
                    onClick={() => setSelected(selected === p.id ? null : p.id)}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-1000 ease-linear ${
                      selected === p.id ? "z-20" : "z-10"
                    }`}
                    style={at(p.x, p.y)}
                    aria-label={`${p.name}, position ${p.position ?? "—"}`}
                  >
                    <span
                      className={`grid place-items-center rounded-full font-bold text-white ring-2 ring-ink ${
                        selected === p.id ? "h-7 w-7 text-xs" : "h-5 w-5 text-[10px]"
                      }`}
                      style={{ background: colour(p.name) }}
                    >
                      {p.position || "•"}
                    </span>
                    {(showNames || selected === p.id) && (
                      <span className="absolute left-full top-1/2 ml-1 -translate-y-1/2 whitespace-nowrap rounded bg-ink/85 px-1.5 py-0.5 text-[11px] font-semibold">
                        {shortName(p.name)}
                        {selected === p.id && p.speed != null ? ` · ${p.speed} ${unit}` : ""}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <p className="py-12 text-center text-muted">The map shows up once the server is running.</p>
            )}
          </div>
        </section>
      </div>

      {/* Session feed */}
      <section className="rounded-2xl border border-line bg-panel">
        <header className="border-b border-line px-5 py-4">
          <h2 className="font-display text-xl font-extrabold">Session feed</h2>
        </header>
        {(data?.events ?? []).length === 0 ? (
          <p className="px-5 py-6 text-muted">Laps, contacts and drivers joining show up here.</p>
        ) : (
          <ol className="max-h-96 divide-y divide-line overflow-y-auto">
            {[...(data?.events ?? [])].reverse().map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex items-start gap-3 px-5 py-3 text-sm">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${eventDot(e.kind)}`} aria-hidden="true" />
                <span className="flex-1">
                  <EventText e={e} unit={unit} />
                </span>
                <span className="shrink-0 text-xs text-muted">{ago(e.ago + sinceFetch)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function PlayerRow({
  p,
  unit,
  race,
  selected,
  onSelect,
}: {
  p: LivePlayer;
  unit: string;
  race: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  const gone = p.status === "gone";
  return (
    <tr
      onClick={onSelect}
      className={`cursor-pointer border-t border-line hover:bg-white/5 ${selected ? "bg-racing/10" : ""} ${gone ? "opacity-50" : ""}`}
    >
      <td className="px-4 py-3 font-display text-lg font-black italic">
        {p.position || "—"}
        {!!p.posChange && (
          <span className={`ml-1 text-xs not-italic ${p.posChange > 0 ? "text-emerald-400" : "text-red-400"}`}>
            {p.posChange > 0 ? "▲" : "▼"}
            {Math.abs(p.posChange)}
          </span>
        )}
      </td>
      <td className="px-2 py-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: colour(p.name) }} aria-hidden="true" />
          <span className="font-bold">{p.name}</span>
          {p.status && p.status !== "track" && (
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted">{statusText(p.status)}</span>
          )}
        </div>
        <div className="mt-0.5 pl-5 text-xs text-muted">
          {p.modelName || p.model}
          {p.gear != null && !gone ? ` · gear ${p.gear}` : ""}
        </div>
        {p.progress != null && !gone && (
          <div className="mt-1 ml-5 h-0.5 w-24 bg-line">
            <div className="h-full bg-racing" style={{ width: `${Math.round(p.progress * 100)}%` }} />
          </div>
        )}
      </td>
      <td className="px-2 py-3 text-right tabular-nums">{p.laps || 0}</td>
      <td className="px-2 py-3 text-right font-mono">
        <Time value={p.bestLap} state={p.bestState} />
      </td>
      <td className="px-2 py-3 text-right font-mono text-muted">
        {p.gap || (p.position === 1 && race ? "Leader" : "")}
        {p.interval && p.interval !== p.gap && <div className="text-[11px]">{p.interval}</div>}
      </td>
      <td className="px-2 py-3 text-right font-mono">
        <Time value={p.lastLap} state={p.lastState} />
      </td>
      {[0, 1, 2].map((k) => (
        <td key={k} className="px-2 py-3 text-right font-mono text-xs">
          <Time value={p.sectors?.[k]} state={p.sectorStates?.[k]} />
        </td>
      ))}
      <td className="px-4 py-3 text-right tabular-nums">
        {p.id >= 0 && !gone && p.speed != null ? (
          <>
            {p.speed} <span className="text-xs text-muted">{unit}</span>
          </>
        ) : (
          "—"
        )}
      </td>
    </tr>
  );
}

function Time({ value, state }: { value?: string; state?: LiveState }) {
  if (!value) return <span className="text-muted">—</span>;
  const cls =
    state === "session"
      ? "bg-fuchsia-600 text-white"
      : state === "personal"
        ? "bg-emerald-600 text-white"
        : state === "cut"
          ? "bg-amber-500 text-white line-through"
          : "";
  return <span className={`rounded px-1 ${cls}`}>{value}</span>;
}

function EventText({ e, unit }: { e: LiveEvent; unit: string }) {
  const name = <strong>{e.name}</strong>;
  const lap = (cls: string) => <span className={`rounded px-1 font-mono font-semibold ${cls}`}>{e.lap}</span>;
  const where = e.where ? (
    <>
      {" "}
      at <strong>{e.where}</strong>
    </>
  ) : null;
  const speed = (
    <span className="font-semibold">
      {e.speed ?? 0} {unit}
    </span>
  );
  switch (e.kind) {
    case "best":
      return <>{name} sets the fastest lap {lap("bg-fuchsia-600 text-white")}</>;
    case "personal":
      return <>{name} improves to {lap("bg-emerald-600 text-white")}</>;
    case "contact":
      return (
        <>
          {name} hits {e.other ? <strong>{e.other}</strong> : "a car"} at {speed}
          {where}
        </>
      );
    case "wall":
      return (
        <>
          {name} hits the wall at {speed}
          {where}
        </>
      );
    case "cut":
      return (
        <>
          {name}&apos;s {lap("bg-amber-500 text-white")} doesn&apos;t count: {e.cuts ?? 1} {e.cuts === 1 ? "cut" : "cuts"}
        </>
      );
    case "join":
      return <>{name} joins{e.carName ? ` in the ${e.carName}` : ""}</>;
    case "leave":
      return <>{name} leaves</>;
    case "session":
      return <>{name} starts</>;
    default:
      return name;
  }
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-widest text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-sm ${className}`} aria-hidden="true" />
      {label}
    </li>
  );
}

function clock(data: LiveFeed | null, since: number) {
  const s = data?.session;
  if (!s) return "--:--";
  if (data.race && s.laps > 0) return data.leaderLaps >= s.laps ? "FINISH" : `${Math.min(data.leaderLaps + 1, s.laps)}/${s.laps}`;
  if (data.race && !s.timeLeftSec) return `LAP ${data.leaderLaps + 1}`;
  const left = Math.max(0, Math.round(s.timeLeftSec - since));
  const h = Math.floor(left / 3600);
  const m = Math.floor((left % 3600) / 60);
  const sec = String(left % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${String(m).padStart(2, "0")}:${sec}`;
}

function clockLabel(data: LiveFeed | null) {
  const s = data?.session;
  if (!s) return data?.running ? "Waiting" : "Offline";
  return data.race && (s.laps > 0 || !s.timeLeftSec) ? "Lap" : "Time left";
}

function clockColour(data: LiveFeed | null, since: number) {
  const s = data?.session;
  if (!s) return "text-muted";
  if (data.race && (s.laps > 0 || !s.timeLeftSec)) return "text-white";
  const left = s.timeLeftSec - since;
  return left > 0 && left <= 60 ? "text-red-500" : "text-racing";
}

function lengthText(raw?: string) {
  const t = (raw ?? "").trim();
  const n = Number(t.replace(",", "."));
  if (!t) return "—";
  if (isNaN(n)) return t;
  return n > 100 ? `${(n / 1000).toFixed(2)} km` : `${n} km`;
}

function sessionBar(type?: string) {
  return { Practice: "bg-sky-600", Qualifying: "bg-amber-500", Race: "bg-red-600", Booking: "bg-zinc-500" }[type ?? ""] ?? "kerb";
}

function sessionChip(type: string) {
  return { Practice: "bg-sky-600", Qualifying: "bg-amber-500", Race: "bg-red-600" }[type] ?? "bg-zinc-500";
}

function statusText(status: string) {
  return { out: "Out lap", stopped: "Stopped", gone: "Left" }[status] ?? status;
}

function eventDot(kind: string) {
  return (
    {
      best: "bg-fuchsia-500",
      personal: "bg-emerald-500",
      contact: "bg-red-500",
      wall: "bg-amber-500",
      cut: "bg-amber-400",
      join: "bg-sky-500",
      leave: "bg-zinc-400",
      session: "bg-electric",
    }[kind] ?? "bg-zinc-400"
  );
}

function ago(seconds: number) {
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds} s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  return `${Math.floor(seconds / 3600)} h ago`;
}

/** A stable colour per driver name. */
function colour(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360} 75% 50%)`;
}

function shortName(name: string) {
  const parts = name.trim().split(/\s+/);
  const short = parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(" ")}` : name;
  return short.length > 16 ? `${short.slice(0, 15)}…` : short;
}
