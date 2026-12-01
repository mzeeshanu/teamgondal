// Team Gondal's Assetto Corsa server (hosted on AssettoHosting.com).
// Status is read live from the server's public lobby port (the same /INFO the game's server list uses).

const host = process.env.AC_SERVER_HOST || "38.68.134.84";
const httpPort = process.env.AC_SERVER_HTTP_PORT || "18720";

export const acServer = {
  host,
  gamePort: Number(process.env.AC_SERVER_GAME_PORT || 19720),
  httpPort: Number(httpPort),
  /** Opens Content Manager straight into the server. */
  joinUrl: `https://acstuff.ru/s/q:race/online/join?ip=${host}&httpPort=${httpPort}`,
  /** Our own live timing page, fed by the hosting panel through /api/live. */
  liveTimingUrl: "/live",
  /** The hosting panel (Server Manager). Its public live feed and track maps need no login. */
  panelUrl: (process.env.AC_SERVER_PANEL_URL || "https://usa5.assettohosting.com:60720").replace(/\/$/, ""),
};

export type AcServerStatus = {
  name: string;
  players: number;
  maxPlayers: number;
  track: string;
  cars: string[];
  session: "Practice" | "Qualifying" | "Race" | "Booking";
  minutesLeft: number | null;
  passwordProtected: boolean;
};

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

const SESSION_TYPES: Record<number, AcServerStatus["session"]> = { 0: "Booking", 1: "Practice", 2: "Qualifying", 3: "Race" };

// Content folder ids shown to people. Unknown ids are turned into words.
const TRACK_NAMES: Record<string, string> = {
  geosetto_slc_blockout: "Salt Lake City: State Street",
  "ks_nordschleife-touristenfahrten": "Nordschleife Tourist",
  ks_nordschleife: "Nordschleife",
  ks_zandvoort: "Zandvoort",
};
const CAR_NAMES: Record<string, string> = {
  ks_bmw_m235i_racing: "BMW M235i Racing",
};

function humanize(id: string) {
  return id
    .replace(/^ks_/, "")
    .split(/[_-]/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

/** Live server status, or null when the server is stopped or unreachable. */
export async function getAcServerStatus(): Promise<AcServerStatus | null> {
  try {
    const res = await fetch(`http://${host}:${httpPort}/INFO`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const info = (await res.json()) as Info;
    const track = info.track.split("-")[0];
    return {
      name: info.name,
      players: info.clients,
      maxPlayers: info.maxclients,
      track: TRACK_NAMES[info.track] ?? TRACK_NAMES[track] ?? humanize(track),
      cars: info.cars.map((c) => CAR_NAMES[c] ?? humanize(c)),
      session: SESSION_TYPES[info.sessiontypes[info.session] ?? 1] ?? "Practice",
      minutesLeft: info.timeleft > 0 ? Math.ceil(info.timeleft / 60) : null,
      passwordProtected: info.pass,
    };
  } catch {
    return null;
  }
}
