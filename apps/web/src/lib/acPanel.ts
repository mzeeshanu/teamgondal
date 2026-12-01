// Server side client for the AssettoHosting panel (Assetto Corsa Server Manager).
// The panel has no write API, so this signs in as a Write account and uses the same
// form posts as the panel's own buttons. Never import this from a client component.
import { acServer } from "./acServer";

const PANEL = acServer.panelUrl;
const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"] as const;
export type Day = (typeof DAYS)[number];
export const WEEK: Day[] = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

/** The zone race times are entered and shown in. The panel itself repeats schedules in UTC. */
export const scheduleZone = process.env.AC_SCHEDULE_TZ || "America/Denver";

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
  return Boolean(process.env.AC_PANEL_USER && process.env.AC_PANEL_PASSWORD);
}

let cookie = "";

async function login() {
  const res = await fetch(`${PANEL}/login`, {
    method: "POST",
    redirect: "manual",
    cache: "no-store",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      username: process.env.AC_PANEL_USER ?? "",
      password: process.env.AC_PANEL_PASSWORD ?? "",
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

async function panel(path: string, init: RequestInit = {}, retried = false): Promise<Response> {
  if (!panelConfigured()) throw new Error("Race control is not set up: AC_PANEL_USER and AC_PANEL_PASSWORD are missing.");
  if (!cookie) await login();
  const res = await fetch(`${PANEL}${path}`, {
    ...init,
    redirect: "manual",
    cache: "no-store",
    headers: { ...(init.headers as Record<string, string>), cookie, "HX-Request": "true" },
    signal: AbortSignal.timeout(15000),
  });
  const signedOut = res.status === 401 || (res.status >= 300 && res.status < 400 && /login/.test(res.headers.get("location") ?? ""));
  if (signedOut && !retried) {
    cookie = "";
    return panel(path, init, true);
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

/** Car folders and names of one race, for the downloads list. */
export async function raceDetail(id: string): Promise<RaceDetail | null> {
  const html = await (await panel(`/custom/new?from=${id}`)).text();
  const m = html.match(/<script type="application\/json" id="race-data">([\s\S]*?)<\/script>/);
  if (!m) return null;
  const data = JSON.parse(m[1]) as { track: string; layout: string; cars: string[]; allCars: { Folder: string; Name: string }[] };
  return {
    track: data.track,
    layout: data.layout,
    cars: data.cars.map((c) => ({ id: c, name: data.allCars.find((x) => x.Folder === c)?.Name ?? c })),
  };
}

export async function startRace(id: string) {
  const res = await panel(`/custom/${id}/start`, { method: "POST" });
  if (!res.ok) throw new Error(`The panel would not start the race (${res.status}).`);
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
