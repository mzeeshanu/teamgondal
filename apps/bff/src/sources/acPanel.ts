// Client for the AssettoHosting panel (Assetto Corsa Server Manager) of our own server.
// The panel has no write API, so this signs in as a Write account and uses the same
// form posts as the panel's own buttons. The login lives only in the BFF's environment.
import type { ContentKind, Day } from "@tg/contracts";
import { config } from "../config";
import { parseStats, type PanelStats } from "./panelStats";

const PANEL = config.gondal.panelUrl;
const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;
export type { Day };
export const WEEK: Day[] = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

/** The zone race times are entered and shown in. The panel itself repeats schedules in UTC. */
export const scheduleZone = config.scheduleZone;

export type PanelRace = {
  id: string;
  name: string;
  running: boolean;
  track: string;
  layout: string;
  trackName: string;
  cars: string;
  sessions: string[];
  timeOfDay: string;
  weather: string;
  slots: string;
  /** Weekly rule in local days and time, when the race repeats on set days. */
  schedule: { days: Day[]; time: string } | null;
  /** Panel schedule we could not read as a weekly rule (made in the panel by hand). */
  otherSchedule: boolean;
};

export type RaceDetail = { cars: { id: string; name: string }[]; track: string; layout: string };

export function panelConfigured() {
  return Boolean(config.gondal.panelUser && config.gondal.panelPassword);
}

let cookie = "";

async function login() {
  const res = await fetch(`${PANEL}/login`, {
    method: "POST",
    redirect: "manual",
    cache: "no-store",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      username: config.gondal.panelUser,
      password: config.gondal.panelPassword,
      redirect: "/",
    }),
    signal: AbortSignal.timeout(10000),
  });
  cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  if (!cookie) throw new Error("The server panel refused the website's login.");
}

async function panel(path: string, init: RequestInit = {}, retried = false, timeoutMs = 15000): Promise<Response> {
  if (!panelConfigured()) throw new Error("Race control is not set up: AC_PANEL_USER and AC_PANEL_PASSWORD are missing.");
  if (!cookie) await login();
  const res = await fetch(`${PANEL}${path}`, {
    ...init,
    redirect: "manual",
    cache: "no-store",
    headers: { ...(init.headers as Record<string, string>), cookie, "HX-Request": "true" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  const signedOut = res.status === 401 || (res.status >= 300 && res.status < 400 && /login/.test(res.headers.get("location") ?? ""));
  if (signedOut && !retried) {
    cookie = "";
    return panel(path, init, true, timeoutMs);
  }
  return res;
}

const decode = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

/** Every custom race saved in the panel, read from its Custom Races page. */
export async function listRaces(): Promise<PanelRace[]> {
  const [html, times] = await Promise.all([(await panel("/custom")).text(), scheduleTimes()]);
  return parseCustomRaces(html, times);
}

/** Reads the races off a panel's Custom Races page. Also used for friends' servers on the same panel. */
export function parseCustomRaces(html: string, times: Map<string, Date> = new Map()): PanelRace[] {
  const races = new Map<string, PanelRace>();
  const parts = html.split(/hx-post="\/custom\/([0-9a-f-]{36})\/delete"/);
  // split() with a capture group gives [segment, id, segment, id, ...]
  for (let i = 1; i < parts.length; i += 2) {
    const id = parts[i];
    const seg = parts[i - 1];
    if (races.has(id)) continue;
    const head = seg.match(new RegExp(`<strong[^>]*>([^<]+)</strong>\\s*(<span[^>]*>\\s*Running)?[\\s\\S]{0,400}?/custom/${id}/star`));
    if (!head) continue;
    const body = seg.slice(seg.indexOf(`/custom/${id}/star`));
    const pick = (re: RegExp) => decode(body.match(re)?.[1] ?? "");
    const dd = (label: string) => pick(new RegExp(`<dt[^>]*>${label}</dt>\\s*<dd[^>]*>([\\s\\S]*?)</dd>`));
    const sessions = (body.match(/<dt[^>]*>Sessions<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/)?.[1] ?? "")
      .split(/<br\s*\/?>/)
      .map(decode)
      .filter(Boolean);
    const scheduled = /title="Start this race by itself at a time"[^>]*>(?:\s|<[^>]+>)*Scheduled/.test(body) || />\s*Scheduled\s*<\/button>/.test(body);
    const rrule = pick(/rrule: '([^']*)'/);
    const name = decode(head[1]);
    const weekly = scheduled ? fromUtcRule(rrule, times.get(name)) : null;
    races.set(id, {
      id,
      name,
      running: Boolean(head[2]),
      track: pick(/preview\/track\?track=([^&"]*)/),
      layout: pick(/preview\/track\?track=[^&"]*&(?:amp;)?layout=([^"&]*)/),
      trackName: pick(/\/star[\s\S]*?<strong[^>]*>([^<]+)<\/strong>/) || pick(/<strong[^>]*>([^<]+)<\/strong>/),
      cars: pick(/<small(?![^>]*title)[^>]*>([^<]+)<\/small>/),
      sessions,
      timeOfDay: dd("Time of day"),
      weather: dd("Weather"),
      slots: dd("Entry list"),
      schedule: weekly,
      otherSchedule: scheduled && !weekly,
    });
  }
  return [...races.values()];
}

/** Best laps per track and driver totals from our panel's Statistics page. */
export async function panelStats(): Promise<PanelStats> {
  return parseStats(await (await panel("/stats")).text());
}

/** Car folders and names of one race, for the downloads list. */
export async function raceDetail(id: string): Promise<RaceDetail | null> {
  const data = await raceData(id).catch(() => null);
  if (!data) return null;
  return {
    track: data.track,
    layout: data.layout,
    cars: data.cars.map((c) => ({ id: c, name: data.allCars.find((x) => x.Folder === c)?.Name ?? c })),
  };
}

// ----- building races -----

type PanelCar = { Folder: string; Name: string; Brand?: string; Skins?: string[] };
type PanelTrack = { Folder: string; Name: string; Layouts: { Folder: string; Name: string; Pitboxes: number }[] };
export type RaceData = {
  track: string;
  layout: string;
  cars: string[];
  sunAngle?: number;
  practiceMinutes?: number;
  maxClients?: number;
  weather?: Record<string, unknown>[];
  tracks: PanelTrack[];
  allCars: PanelCar[];
};

async function raceData(from?: string): Promise<RaceData> {
  const html = await (await panel(from ? `/custom/new?from=${encodeURIComponent(from)}` : "/custom/new")).text();
  return parseRaceData(html);
}

/** The JSON the panel's race form is built from: the race's cars and track, and everything installed. */
export function parseRaceData(html: string): RaceData {
  const m = html.match(/<script type="application\/json" id="race-data">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("Could not read the race form from the server panel.");
  return JSON.parse(m[1]) as RaceData;
}

export type RaceSetup = {
  name: string;
  track: string;
  layout: string;
  cars: string[];
  practice: number;
  qualify: number;
  race: number;
  raceIn: "Laps" | "Time";
  timeOfDay: string;
};

export type Catalog = {
  tracks: { track: string; layout: string; name: string; slots: number }[];
  cars: { id: string; name: string }[];
  maxClients: number;
};

const sunAngle = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return Math.max(-80, Math.min(80, Math.round((h + m / 60 - 13) * 16)));
};
const fromSunAngle = (angle: number) => {
  const mins = Math.round((13 + angle / 16) * 60);
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
};

/** Every track layout and car installed on the server, plus a starting setup (from a saved race, if given). */
export async function catalog(from?: string): Promise<{ catalog: Catalog; setup: Omit<RaceSetup, "name"> }> {
  const data = await raceData(from);
  const tracks = data.tracks
    .flatMap((t) => t.Layouts.map((l) => ({ track: t.Folder, layout: l.Folder || "", name: l.Name || t.Name, slots: l.Pitboxes })))
    .sort((a, b) => a.name.localeCompare(b.name));
  const cars = data.allCars.map((c) => ({ id: c.Folder, name: c.Name || c.Folder })).sort((a, b) => a.name.localeCompare(b.name));
  return {
    catalog: { tracks, cars, maxClients: data.maxClients || 18 },
    setup: {
      track: data.track,
      layout: data.layout || "",
      cars: data.cars ?? [],
      practice: from ? data.practiceMinutes || 30 : 30,
      qualify: 0,
      race: 0,
      raceIn: "Laps",
      timeOfDay: typeof data.sunAngle === "number" ? fromSunAngle(data.sunAngle) : "14:00",
    },
  };
}

/**
 * Creates a custom race, or updates the one with the same name, and returns its id.
 * The grid fills every pit box, cycling through the cars and their skins.
 */
export async function saveRace(setup: RaceSetup): Promise<string> {
  const [data, races] = await Promise.all([raceData(), listRaces()]);
  const track = data.tracks.find((t) => t.Folder === setup.track);
  const layout = track?.Layouts.find((l) => (l.Folder || "") === setup.layout);
  if (!track || !layout) throw new Error("That track is not on the server.");
  const cars = setup.cars.map((id) => {
    const car = data.allCars.find((c) => c.Folder === id);
    if (!car) throw new Error(`The car ${id} is not on the server.`);
    return car;
  });
  if (cars.length === 0) throw new Error("Pick at least one car.");
  const slots = Math.min(data.maxClients || 18, layout.Pitboxes || 18);
  const entrants = Array.from({ length: slots }, (_, i) => {
    const car = cars[i % cars.length];
    const skins = car.Skins?.length ? car.Skins : [""];
    return {
      InternalUUID: crypto.randomUUID(),
      PitBox: i,
      Name: "",
      Team: "",
      GUID: "",
      Model: car.Folder,
      Skin: skins[Math.floor(i / cars.length) % skins.length],
      Ballast: 0,
      SpectatorMode: 0,
      Restrictor: 0,
      FixedSetup: "",
      IsPlaceHolder: false,
    };
  });
  const existing = races.find((r) => r.name.toLowerCase() === setup.name.toLowerCase());

  const f = new URLSearchParams();
  const set = (k: string, v: string | number) => f.append(k, String(v));
  set("UUID", existing?.id ?? "");
  set("EntryList", JSON.stringify(entrants));
  set("Weather", JSON.stringify([{ ...(data.weather?.[0] ?? {}), Graphics: "3_clear" }]));
  set("Track", setup.track);
  set("TrackLayout", setup.layout);
  set("CustomTrackEnabled", 0);
  set("CustomTrack", "");
  set("CustomConfigTrack", "");
  set("TimeAttack", 0);
  for (const c of setup.cars) set("Cars", c);
  set("BOOK.Enabled", 0); set("BOOK.Name", "Booking"); set("BOOK.Time", 10); set("BOOK.IsOpen", 0);
  set("PRACTICE.Enabled", setup.practice ? 1 : 0); set("PRACTICE.Name", "Practice"); set("PRACTICE.Time", setup.practice || 10); set("PRACTICE.IsOpen", 1);
  set("QUALIFY.Enabled", setup.qualify ? 1 : 0); set("QUALIFY.Name", "Qualify"); set("QUALIFY.Time", setup.qualify || 10); set("QUALIFY.IsOpen", 1);
  set("QualifyMaxWaitPercentage", 200);
  set("RACE.Enabled", setup.race ? 1 : 0); set("RACE.Name", "Race");
  set("RACE.TimeOrLaps", setup.raceIn);
  set("RACE.Time", setup.raceIn === "Time" && setup.race ? setup.race : 15);
  set("RACE.Laps", setup.raceIn === "Laps" && setup.race ? setup.race : 5);
  set("RACE.IsOpen", 2); set("RACE.WaitTime", 60);
  set("RacePitWindowStart", 0); set("RacePitWindowEnd", 0); set("RaceOverTime", 180); set("RaceGasPenalty", 0);
  set("ReversedGridRacePositions", 0); set("RaceExtraLap", 0);
  set("MaxClients", slots);
  set("PickupModeEnabled", 1); set("LockedEntryList", 0);
  for (const k of ["DriverSwapEnabled", "DriverSwapMinTime", "DriverSwapDisqualifyTime", "DriverSwapPenaltyTime", "DriverSwapMinimumNumberOfSwaps", "DriverSwapNotEnoughSwapsPenalty"]) set(k, 0);
  set("ABSAllowed", 1); set("TractionControlAllowed", 1); set("StabilityControlAllowed", 0); set("AutoClutchAllowed", 1); set("TyreBlanketsAllowed", 1);
  set("SunAngle", sunAngle(setup.timeOfDay)); set("TimeOfDayMultiplier", 0);
  set("LegalTyres", ""); set("FuelRate", 100); set("DamageMultiplier", 50); set("TyreWearRate", 100);
  set("ForceVirtualMirror", 1);
  set("SessionStart", 95); set("Randomness", 2); set("SessionTransfer", 90); set("LapGain", 10);
  set("MaxBallastKilograms", 50); set("AllowedTyresOut", 3); set("MaxContactsPerKilometer", -1);
  set("StartRule", 2); set("LoopMode", 1); set("ResultScreenTime", 60); set("DisableDRSZones", 0);
  set("OverridePassword", 0); set("ReplacementPassword", "");
  set("CustomRaceName", setup.name);
  set("action", "justSave");

  const res = await panel("/custom/save", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: f,
  });
  if (res.status >= 400) throw new Error(`The panel would not save the race (${res.status}).`);
  if (existing) return existing.id;
  const saved = (await listRaces()).find((r) => r.name.toLowerCase() === setup.name.toLowerCase());
  if (!saved) throw new Error("The panel did not save the race.");
  return saved.id;
}

export async function startRace(id: string) {
  const res = await panel(`/custom/${id}/start`, { method: "POST" });
  if (!res.ok) throw new Error(`The panel would not start the race (${res.status}).`);
}

export type UploadEntry = { path: string; file: File };

const MAX_BATCH_BYTES = 40 * 1024 * 1024;
const MAX_BATCH_FILES = 400;

/**
 * Uploads filtered server files for one or more cars or tracks to the AssettoHosting panel,
 * using the same `/content/upload/{cars|tracks}` endpoint as the panel's own uploader.
 */
export async function uploadContent(kind: ContentKind, entries: UploadEntry[]): Promise<void> {
  if (entries.length === 0) throw new Error("No server files to upload.");
  let batch: UploadEntry[] = [];
  let bytes = 0;

  const flush = async () => {
    const form = new FormData();
    for (const entry of batch) {
      const base = entry.path.split("/").pop() || "file";
      form.append("path", entry.path);
      form.append("file", entry.file, base);
    }
    const res = await panel(`/content/upload/${kind}`, { method: "POST", body: form }, false, 120_000);
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
      throw new Error(`The panel refused the upload (${res.status})${detail ? `: ${detail}` : "."}`);
    }
    batch = [];
    bytes = 0;
  };

  for (const entry of entries) {
    if (batch.length > 0 && (bytes + entry.file.size > MAX_BATCH_BYTES || batch.length >= MAX_BATCH_FILES)) {
      await flush();
    }
    batch.push(entry);
    bytes += entry.file.size;
  }
  if (batch.length > 0) await flush();
}

/**
 * The panel re-reads its content folders at most every 30 seconds. Polls until every uploaded
 * folder shows up in the race form (or `maxWaitMs` elapses).
 */
export async function waitForContent(kind: ContentKind, folders: string[], maxWaitMs = 35_000): Promise<boolean> {
  const wanted = new Set(folders);
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    const data = await raceData().catch(() => null);
    if (data) {
      const present = new Set(kind === "cars" ? data.allCars.map((c) => c.Folder) : data.tracks.map((t) => t.Folder));
      if ([...wanted].every((f) => present.has(f))) return true;
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await new Promise((r) => setTimeout(r, Math.min(3500, remaining)));
  }
  return false;
}

/**
 * Repeats a race every week on the given local days at a local time. The panel expands
 * the rule in UTC, so the days are shifted when the local time falls on another UTC day.
 */
export async function setWeeklySchedule(id: string, days: Day[], time: string) {
  if (days.length === 0) return clearSchedule(id);
  const start = nextLocal(days, time);
  const shift = utcDayShift(start, time);
  const utcDays = days.map((d) => DAYS[(DAYS.indexOf(d) + shift + 7) % 7]);
  const body = new URLSearchParams({
    start: start.toISOString(),
    tz: scheduleZone,
    repeat: "custom",
    rrule: `FREQ=WEEKLY;BYDAY=${utcDays.join(",")}`,
    action: "add",
  });
  const res = await panel(`/custom/${id}/schedule`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) throw new Error(`The panel would not save the schedule (${res.status}).`);
}

export async function clearSchedule(id: string) {
  const res = await panel(`/custom/${id}/schedule`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ action: "remove", repeat: "none", rrule: "", start: "", tz: scheduleZone }),
  });
  if (!res.ok) throw new Error(`The panel would not remove the schedule (${res.status}).`);
}

/** UTC start time of each scheduled race, from the panel's calendar feed. */
async function scheduleTimes(): Promise<Map<string, Date>> {
  const out = new Map<string, Date>();
  const ics = await (await panel("/events.ics")).text();
  for (const ev of ics.split("BEGIN:VEVENT").slice(1)) {
    const start = ev.match(/DTSTART:(\d{8}T\d{6}Z)/)?.[1];
    const summary = ev.match(/SUMMARY:(.*)/)?.[1]?.replace(/\\,/g, ",").trim();
    if (!start || !summary) continue;
    const name = summary.replace(/ \(Custom Race\).*$/, "");
    const date = new Date(start.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, "$1-$2-$3T$4:$5:$6Z"));
    if (!out.has(name)) out.set(name, date);
  }
  return out;
}

// ----- time zone helpers -----

function localParts(date: Date) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: scheduleZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return {
    day: get("weekday").slice(0, 2).toUpperCase() as Day,
    time: `${get("hour")}:${get("minute")}`,
    ymd: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

/** The UTC instant of a local wall time on a local date in the schedule zone. */
function zonedTime(ymd: string, time: string) {
  const guess = new Date(`${ymd}T${time}:00Z`);
  for (let i = 0; i < 2; i++) {
    const p = localParts(guess);
    const shown = new Date(`${p.ymd}T${p.time}:00Z`).getTime();
    guess.setTime(guess.getTime() - (shown - new Date(`${ymd}T${time}:00Z`).getTime()));
  }
  return guess;
}

/** Next local occurrence of any of the days at the time. */
function nextLocal(days: Day[], time: string) {
  const now = Date.now();
  for (let i = 0; i < 8; i++) {
    const ymd = localParts(new Date(now + i * 86400000)).ymd;
    const at = zonedTime(ymd, time);
    if (at.getTime() > now && days.includes(localParts(at).day)) return at;
  }
  return zonedTime(localParts(new Date(now + 86400000)).ymd, time);
}

/** How many days the UTC date is ahead of the local date at that instant (-1, 0 or 1). */
function utcDayShift(at: Date, time: string) {
  void time;
  const local = localParts(at).ymd;
  const utc = at.toISOString().slice(0, 10);
  return Math.round((Date.parse(utc) - Date.parse(local)) / 86400000);
}

/** Reads a panel rule of UTC days back into local days and time, using a known start. */
function fromUtcRule(rrule: string, start: Date | undefined): PanelRace["schedule"] {
  const byday = rrule.match(/^FREQ=WEEKLY;BYDAY=([A-Z,]+)$/)?.[1];
  if (!byday || !start) return null;
  const shift = utcDayShift(start, "");
  const days = byday
    .split(",")
    .map((d) => DAYS[(DAYS.indexOf(d as Day) - shift + 7) % 7])
    .filter(Boolean);
  return { days: WEEK.filter((d) => days.includes(d)), time: localParts(start).time };
}

/** The race whose latest weekly start is the most recent one before now: what the schedule says should be on. */
export function scheduledNow(races: PanelRace[], now = new Date()) {
  let best: { race: PanelRace; at: Date } | null = null;
  for (const race of races) {
    if (!race.schedule) continue;
    for (let i = 0; i < 8; i++) {
      const ymd = localParts(new Date(now.getTime() - i * 86400000)).ymd;
      const at = zonedTime(ymd, race.schedule.time);
      if (at > now || !race.schedule.days.includes(localParts(at).day)) continue;
      if (!best || at > best.at) best = { race, at };
      break;
    }
  }
  return best;
}

/** Upcoming starts over the next week, for the public schedule. */
export function weekAhead(races: PanelRace[], now = new Date()) {
  const out: { race: PanelRace; at: Date }[] = [];
  for (const race of races) {
    if (!race.schedule) continue;
    for (let i = 0; i < 8; i++) {
      const ymd = localParts(new Date(now.getTime() + i * 86400000)).ymd;
      const at = zonedTime(ymd, race.schedule.time);
      if (at > now && at.getTime() - now.getTime() < 7 * 86400000 && race.schedule.days.includes(localParts(at).day)) out.push({ race, at });
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
