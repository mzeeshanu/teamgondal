// Elite Automotive Club's Assetto Corsa server, a friend of the team on the same hosting.
// Read only: this signs in to their panel to read races, content and lap records, and never
// posts a form or changes anything there. Never import this from a client component.
import { unstable_cache } from "next/cache";
import { elite } from "./elite";
import { parseCustomRaces, parseRaceData, type PanelRace } from "./acPanel";
import { parseStats, type PanelStats } from "./panelStats";

const PANEL = (process.env.FRIEND_PANEL_URL || "").replace(/\/$/, "");

export const eliteServer = { ...elite.server, discordInvite: elite.discordInvite };
const { host, httpPort } = elite.server;

export function elitePanelConfigured() {
  return Boolean(PANEL && process.env.FRIEND_PANEL_USER && process.env.FRIEND_PANEL_PASSWORD);
}

let cookie = "";

async function login() {
  const res = await fetch(`${PANEL}/login`, {
    method: "POST",
    redirect: "manual",
    cache: "no-store",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      username: process.env.FRIEND_PANEL_USER ?? "",
      password: process.env.FRIEND_PANEL_PASSWORD ?? "",
      redirect: "/",
    }),
    signal: AbortSignal.timeout(10000),
  });
  cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  if (!cookie) throw new Error("Elite's server panel refused the website's login.");
}

/** GET a panel page, signing in again once if the session ran out. */
async function page(path: string, retried = false): Promise<string> {
  if (!elitePanelConfigured()) throw new Error("FRIEND_PANEL_URL, FRIEND_PANEL_USER and FRIEND_PANEL_PASSWORD are not set.");
  if (!cookie) await login();
  const res = await fetch(`${PANEL}${path}`, {
    redirect: "manual",
    cache: "no-store",
    headers: { cookie },
    signal: AbortSignal.timeout(15000),
  });
  const signedOut = res.status === 401 || (res.status >= 300 && res.status < 400 && /login/.test(res.headers.get("location") ?? ""));
  if (signedOut && !retried) {
    cookie = "";
    return page(path, true);
  }
  if (!res.ok) throw new Error(`Elite's panel answered ${res.status} for ${path}.`);
  return res.text();
}

export type EliteRace = PanelRace & {
  carList: { id: string; name: string }[];
};


/** The custom races saved on their panel, each with its car folders and names. */
async function readRaces(): Promise<EliteRace[]> {
  const races = parseCustomRaces(await page("/custom"));
  return Promise.all(
    races.map(async (race) => {
      try {
        // The panel's "new race from this one" form: a read, it saves nothing.
        const data = parseRaceData(await page(`/custom/new?from=${encodeURIComponent(race.id)}`));
        const carList = (data.cars ?? []).map((id) => ({ id, name: data.allCars.find((c) => c.Folder === id)?.Name || id }));
        return { ...race, carList };
      } catch {
        return { ...race, carList: [] };
      }
    }),
  );
}

/** Best laps per track and every driver's totals, from the panel's Statistics page. */
async function readStats(): Promise<PanelStats> {
  return parseStats(await page("/stats"));
}

/** Names of every car and track layout installed, by folder, to label the live setup. */
async function readNames(): Promise<{ cars: Record<string, string>; tracks: Record<string, string> }> {
  const data = parseRaceData(await page("/custom/new"));
  const cars: Record<string, string> = {};
  const tracks: Record<string, string> = {};
  for (const c of data.allCars) cars[c.Folder] = c.Name || c.Folder;
  for (const t of data.tracks) {
    tracks[t.Folder] = t.Name || t.Folder;
    for (const l of t.Layouts) if (l.Folder) tracks[`${t.Folder}-${l.Folder}`] = l.Name || t.Name || t.Folder;
  }
  return { cars, tracks };
}

// He changes setups by hand, so keep these short: the live setup itself is read on every page render.
const cachedRaces = unstable_cache(readRaces, ["elite-races"], { revalidate: 60, tags: ["elite"] });
const cachedStats = unstable_cache(readStats, ["elite-stats"], { revalidate: 60, tags: ["elite"] });
const cachedNames = unstable_cache(readNames, ["elite-names"], { revalidate: 600, tags: ["elite"] });

export async function eliteNames() {
  if (!elitePanelConfigured()) return null;
  return cachedNames().catch(() => null);
}

export async function eliteRaces(): Promise<EliteRace[] | null> {
  if (!elitePanelConfigured()) return null;
  return cachedRaces().catch(() => null);
}

export async function eliteStats(): Promise<PanelStats | null> {
  if (!elitePanelConfigured()) return null;
  return cachedStats().catch(() => null);
}

export type EliteStatus = {
  players: number;
  maxPlayers: number;
  /** Track folder with its layout, as the server reports it (gt_dragontrail-2garden). */
  track: string;
  /** Car folders on the entry list right now. */
  cars: string[];
  session: string;
  minutesLeft: number | null;
  passwordProtected: boolean;
  /** Download links the server hands Content Manager, by car or track folder. */
  links: Record<string, string>;
  /** Who is connected now, with their car folder. */
  drivers: { name: string; car: string }[];
};

const SESSION_TYPES: Record<number, string> = { 0: "Booking", 1: "Practice", 2: "Qualifying", 3: "Race" };

/** Live status from the server's public lobby port, or null when it is down. */
export async function eliteStatus(): Promise<EliteStatus | null> {
  try {
    const res = await fetch(`http://${host}:${httpPort}/api/details`, {
      next: { revalidate: 15 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const d = (await res.json()) as {
      clients: number;
      maxclients: number;
      track: string;
      cars: string[];
      timeleft: number;
      session: number;
      sessiontypes: number[];
      pass: boolean;
      content?: { cars?: Record<string, { url?: string }>; track?: { url?: string } };
      players?: { Cars?: { Model: string; DriverName: string | null; IsConnected: boolean }[] };
    };
    const links: Record<string, string> = {};
    for (const [id, c] of Object.entries(d.content?.cars ?? {})) if (c.url) links[id] = c.url;
    if (d.content?.track?.url) links[d.track.split("-")[0]] = d.content.track.url;
    return {
      players: d.clients,
      maxPlayers: d.maxclients,
      track: d.track,
      cars: [...new Set(d.cars)],
      minutesLeft: d.timeleft > 0 ? Math.ceil(d.timeleft / 60) : null,
      session: SESSION_TYPES[d.sessiontypes[d.session] ?? 1] ?? "Practice",
      passwordProtected: d.pass,
      links,
      drivers: (d.players?.Cars ?? [])
        .filter((c) => c.IsConnected && c.DriverName)
        .map((c) => ({ name: c.DriverName as string, car: c.Model })),
    };
  } catch {
    return null;
  }
}


const humanize = (id: string) =>
  id
    .replace(/^ks_/, "")
    .split(/[_-]/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

export type EliteLive = {
  status: EliteStatus;
  trackName: string;
  /** The cars and track a driver needs for what's on now. */
  content: { id: string; name: string; type: "Car" | "Track" }[];
  carName: (id: string) => string;
};

/** What's on their server now, with names for the cars and track. Null when it's off. */
export async function eliteLive(): Promise<EliteLive | null> {
  const [status, names] = await Promise.all([eliteStatus(), eliteNames()]);
  if (!status) return null;
  const folder = status.track.split("-")[0];
  const trackName = names?.tracks[status.track] ?? names?.tracks[folder] ?? humanize(status.track);
  const carName = (id: string) => names?.cars[id] ?? humanize(id);
  return {
    status,
    trackName,
    carName,
    content: [
      ...status.cars.map((id) => ({ id, name: carName(id), type: "Car" as const })),
      { id: folder, name: trackName, type: "Track" as const },
    ],
  };
}

export { humanize as humanizeFolder };
