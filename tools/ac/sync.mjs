// Uploads the cars and tracks the presets need from your local Assetto Corsa, then creates or
// updates one custom race per preset on the AssettoHosting panel (matched by name).
//
//   node --env-file=tools/ac/.env tools/ac/sync.mjs            upload missing content, sync presets
//   node --env-file=tools/ac/.env tools/ac/sync.mjs --dry      show what would change
//   node --env-file=tools/ac/.env tools/ac/sync.mjs upload cars <folder...>   upload specific folders
//
// Safe to re-run. Content already on the server is skipped, presets are overwritten in place.
import { randomUUID } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PANEL = (process.env.AC_PANEL_URL || "https://usa5.assettohosting.com:60720").replace(/\/$/, "");
const CONTENT = process.env.AC_CONTENT_DIR || "D:/SteamLibrary/steamapps/common/assettocorsa/content";
const DRY = process.argv.includes("--dry");

// The same file filters the panel's own uploader uses: the server needs data and ui, not models.
const KEEP = {
  cars: [/^data\.acd$/i, /^data\//i, /^tyres\.ini$/i, /^ui\/ui_car\.json$/i, /^ui\/badge\.png$/i, /^skins\/[^/]+\/(ui_skin\.json|preview\.[a-z]+|livery\.[a-z]+)$/i],
  tracks: [/^models[^/]*\.ini$/i, /^([^/]+\/)?data\/(surfaces|drs_zones|map|sections)\.ini$/i, /^([^/]+\/)?map\.png$/i, /^ui\//i],
};

let cookie = "";

async function login() {
  const { AC_PANEL_USER: username, AC_PANEL_PASSWORD: password } = process.env;
  if (!username || !password) throw new Error("Set AC_PANEL_USER and AC_PANEL_PASSWORD in tools/ac/.env");
  const res = await fetch(`${PANEL}/login`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username, password, redirect: "/" }),
  });
  cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const check = await panel("/custom");
  if (!cookie || check.status !== 200) throw new Error(`Panel login failed (${res.status}/${check.status}). Check the user and password.`);
}

function panel(p, init = {}) {
  return fetch(`${PANEL}${p}`, { ...init, redirect: "manual", headers: { cookie, "HX-Request": "true", ...init.headers } });
}

async function raceData(from) {
  const html = await (await panel(from ? `/custom/new?from=${from}` : "/custom/new")).text();
  const m = html.match(/<script type="application\/json" id="race-data">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("Could not read the race form from the panel.");
  return JSON.parse(m[1]);
}

const unescapeHtml = (s) => s.replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

async function listRaces() {
  const html = await (await panel("/custom")).text();
  const races = new Map();
  for (const m of html.matchAll(/<strong[^>]*>([^<]+)<\/strong>[\s\S]{0,600}?\/custom\/([0-9a-f-]{36})\/star/g)) {
    if (!races.has(unescapeHtml(m[1]))) races.set(unescapeHtml(m[1]), m[2]);
  }
  return races;
}

async function walk(dir, base = dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full, base)));
    else out.push(path.relative(base, full).split(path.sep).join("/"));
  }
  return out;
}

async function upload(kind, folder) {
  const root = path.join(CONTENT, kind, folder);
  const files = (await walk(root)).filter((rel) => KEEP[kind].some((re) => re.test(rel)));
  if (files.length === 0) throw new Error(`${kind}/${folder}: nothing to upload. Is it installed in ${CONTENT}?`);
  let batch = [];
  let size = 0;
  let total = 0;
  const send = async () => {
    const form = new FormData();
    for (const rel of batch) {
      form.append("path", `${folder}/${rel}`);
      form.append("file", new File([await readFile(path.join(root, rel))], path.basename(rel)));
    }
    const res = await panel(`/content/upload/${kind}`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`${kind}/${folder}: upload failed (${res.status}) ${await res.text()}`);
    batch = [];
    size = 0;
  };
  for (const rel of files) {
    const bytes = (await stat(path.join(root, rel))).size;
    if (batch.length > 0 && (size + bytes > 60 * 1024 * 1024 || batch.length >= 400)) await send();
    batch.push(rel);
    size += bytes;
    total += bytes;
  }
  if (batch.length > 0) await send();
  console.log(`  uploaded ${kind}/${folder} (${files.length} files, ${(total / 1048576).toFixed(1)} MB)`);
}

function sunAngle(timeOfDay = "14:00") {
  const [h, m] = timeOfDay.split(":").map(Number);
  return Math.max(-80, Math.min(80, Math.round((h + m / 60 - 13) * 16)));
}

function raceForm(preset, data, uuid) {
  const track = data.tracks.find((t) => t.Folder === preset.track);
  const layout = track?.Layouts.find((l) => (l.Folder || "") === (preset.layout || "")) ?? track?.Layouts[0];
  const slots = Math.min(data.maxClients || 18, layout?.Pitboxes || 18);
  const cars = preset.cars.map((id) => {
    const car = data.allCars.find((c) => c.Folder === id);
    if (!car) throw new Error(`${preset.name}: car ${id} is not on the server`);
    return car;
  });
  const entrants = Array.from({ length: slots }, (_, i) => {
    const car = cars[i % cars.length];
    const skins = car.Skins?.length ? car.Skins : [""];
    return {
      InternalUUID: randomUUID(),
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
  const weather = [{ ...(data.weather?.[0] ?? {}), Graphics: preset.weather || "3_clear" }];
  const race = preset.raceLaps || preset.raceMinutes;

  const f = new URLSearchParams();
  const set = (k, v) => f.append(k, String(v));
  set("UUID", uuid ?? "");
  set("EntryList", JSON.stringify(entrants));
  set("Weather", JSON.stringify(weather));
  set("Track", preset.track);
  set("TrackLayout", preset.layout || "");
  set("CustomTrackEnabled", 0);
  set("CustomTrack", "");
  set("CustomConfigTrack", "");
  set("TimeAttack", 0);
  for (const c of preset.cars) set("Cars", c);
  set("BOOK.Enabled", 0); set("BOOK.Name", "Booking"); set("BOOK.Time", 10); set("BOOK.IsOpen", 0);
  set("PRACTICE.Enabled", preset.practice ? 1 : 0); set("PRACTICE.Name", "Practice"); set("PRACTICE.Time", preset.practice || 10); set("PRACTICE.IsOpen", 1);
  set("QUALIFY.Enabled", preset.qualify ? 1 : 0); set("QUALIFY.Name", "Qualify"); set("QUALIFY.Time", preset.qualify || 10); set("QUALIFY.IsOpen", 1);
  set("QualifyMaxWaitPercentage", 200);
  set("RACE.Enabled", race ? 1 : 0); set("RACE.Name", "Race");
  set("RACE.TimeOrLaps", preset.raceLaps ? "Laps" : "Time");
  set("RACE.Time", preset.raceMinutes || 15); set("RACE.Laps", preset.raceLaps || 5);
  set("RACE.IsOpen", 2); set("RACE.WaitTime", 60);
  set("RacePitWindowStart", 0); set("RacePitWindowEnd", 0); set("RaceOverTime", 180); set("RaceGasPenalty", 0);
  set("ReversedGridRacePositions", 0); set("RaceExtraLap", 0);
  set("MaxClients", slots);
  set("PickupModeEnabled", 1); set("LockedEntryList", 0);
  for (const k of ["DriverSwapEnabled", "DriverSwapMinTime", "DriverSwapDisqualifyTime", "DriverSwapPenaltyTime", "DriverSwapMinimumNumberOfSwaps", "DriverSwapNotEnoughSwapsPenalty"]) set(k, 0);
  set("ABSAllowed", 1); set("TractionControlAllowed", 1); set("StabilityControlAllowed", 0); set("AutoClutchAllowed", 1); set("TyreBlanketsAllowed", 1);
  set("SunAngle", sunAngle(preset.timeOfDay)); set("TimeOfDayMultiplier", 0);
  set("LegalTyres", ""); set("FuelRate", 100); set("DamageMultiplier", preset.damage ?? 50); set("TyreWearRate", 100);
  set("ForceVirtualMirror", 1);
  set("SessionStart", 95); set("Randomness", 2); set("SessionTransfer", 90); set("LapGain", 10);
  set("MaxBallastKilograms", 50); set("AllowedTyresOut", 3); set("MaxContactsPerKilometer", -1);
  set("StartRule", 2); set("LoopMode", 1); set("ResultScreenTime", 60); set("DisableDRSZones", 0);
  set("OverridePassword", 0); set("ReplacementPassword", "");
  set("CustomRaceName", preset.name);
  set("action", "justSave");
  return { form: f, slots, layout: layout?.Name ?? preset.track };
}

async function main() {
  await login();
  const args = process.argv.slice(2).filter((a) => a !== "--dry");
  if (args[0] === "upload") {
    for (const folder of args.slice(2)) await upload(args[1], folder);
    return;
  }

  const { presets } = JSON.parse(await readFile(path.join(here, "presets.json"), "utf8"));
  let data = await raceData();
  const haveCars = new Set(data.allCars.map((c) => c.Folder));
  const haveTracks = new Set(data.tracks.map((t) => t.Folder));
  const needCars = [...new Set(presets.flatMap((p) => p.cars))].filter((c) => !haveCars.has(c));
  const needTracks = [...new Set(presets.map((p) => p.track))].filter((t) => !haveTracks.has(t));
  console.log(`Missing on server: ${needCars.length} cars, ${needTracks.length} tracks`);
  for (const t of needTracks) DRY ? console.log(`  would upload tracks/${t}`) : await upload("tracks", t);
  for (const c of needCars) DRY ? console.log(`  would upload cars/${c}`) : await upload("cars", c);
  if (DRY) return;
  // The panel re-reads its content lists at most every 30 seconds.
  if (needCars.length || needTracks.length) {
    for (let i = 0; i < 12; i++) {
      data = await raceData();
      const cars = new Set(data.allCars.map((c) => c.Folder));
      const tracks = new Set(data.tracks.map((t) => t.Folder));
      if (needCars.every((c) => cars.has(c)) && needTracks.every((t) => tracks.has(t))) break;
      await new Promise((r) => setTimeout(r, 5000));
    }
  }

  const existing = await listRaces();
  for (const preset of presets) {
    const uuid = existing.get(preset.name);
    const { form, slots, layout } = raceForm(preset, data, uuid);
    const res = await panel("/custom/save", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: form });
    const text = (await res.text()).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    if (res.status >= 400) throw new Error(`${preset.name}: save failed (${res.status}) ${text.slice(0, 300)}`);
    console.log(`  ${uuid ? "updated" : "created"} "${preset.name}" (${layout}, ${preset.cars.length} cars, ${slots} slots) ${text.slice(0, 120)}`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
