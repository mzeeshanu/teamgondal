// Our Assetto Corsa server's live status, from its public lobby port (the same /INFO the game's server list uses).
import type { LiveSummary } from "@tg/contracts";
import { config } from "../config";
import { swr } from "../lib/cache";

type Info = {
  name: string;
  clients: number;
  maxclients: number;
  track: string;
  cars: string[];
  session: number;
  sessiontypes: number[];
  timeleft: number;
  pass: boolean;
};

const SESSION_TYPES: Record<number, string> = { 0: "Booking", 1: "Practice", 2: "Qualifying", 3: "Race" };

// Content folder ids shown to people. Unknown ids are turned into words.
const TRACK_NAMES: Record<string, string> = {
  geosetto_slc_blockout: "Salt Lake City: State Street",
  "ks_nordschleife-touristenfahrten": "Nordschleife Tourist",
  ks_nordschleife: "Nordschleife",
  ks_zandvoort: "Zandvoort",
};

export function humanize(id: string) {
  return id
    .replace(/^ks_/, "")
    .split(/[_-]/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

async function readStatus(): Promise<LiveSummary | null> {
  const { host, httpPort } = config.gondal;
  try {
    const res = await fetch(`http://${host}:${httpPort}/INFO`, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const info = (await res.json()) as Info;
    const track = info.track.split("-")[0];
    return {
      players: info.clients,
      maxPlayers: info.maxclients,
      track: TRACK_NAMES[info.track] ?? TRACK_NAMES[track] ?? humanize(track),
      session: SESSION_TYPES[info.sessiontypes[info.session] ?? 1] ?? "Practice",
      minutesLeft: info.timeleft > 0 ? Math.ceil(info.timeleft / 60) : null,
    };
  } catch {
    return null;
  }
}

/** Live server status, or null when the server is stopped or unreachable. */
export const gondalStatus = swr(30_000, readStatus, { maxStaleMs: 30_000 });
