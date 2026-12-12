// Race control: read the panel live (no caches) and run its actions. Every action clears the cached
// race lists so public pages show the change on their next render.
import {
  parseContentPath,
  type ActionResult,
  type ContentKind,
  type Day,
  type RaceControlPage,
  type RaceSetup,
  type UploadResult,
} from "@tg/contracts";
import {
  catalog, clearSchedule, listRaces, panelConfigured, saveRace, scheduledNow, scheduleZone, setWeeklySchedule, startRace,
  uploadContent, waitForContent, weekAhead, WEEK, type UploadEntry,
} from "../sources/acPanel";
import { gondalStatus } from "../sources/acServer";
import { clearRaceCaches } from "../sources/gondalRaces";

export async function raceControlPage(from?: string): Promise<RaceControlPage> {
  if (!panelConfigured()) return { state: "unconfigured" };
  try {
    const [races, setup, status] = await Promise.all([listRaces(), catalog(from), gondalStatus()]);
    const planned = scheduledNow(races);
    return {
      state: "ready",
      zone: scheduleZone,
      races: races.map((r) => ({
        id: r.id, name: r.name, running: r.running, trackName: r.trackName, cars: r.cars, sessions: r.sessions,
        timeOfDay: r.timeOfDay, slots: r.slots, schedule: r.schedule, otherSchedule: r.otherSchedule,
      })),
      catalog: setup.catalog,
      setup: setup.setup,
      status,
      planned: planned ? { raceId: planned.race.id, name: planned.race.name, at: planned.at.toISOString() } : null,
      ahead: weekAhead(races).map((s) => ({ raceId: s.race.id, name: s.race.name, at: s.at.toISOString() })),
    };
  } catch (err) {
    return { state: "unreachable", error: err instanceof Error ? err.message : "unknown error" };
  }
}

async function attempt(fn: () => Promise<string>): Promise<ActionResult> {
  try {
    return { ok: true, message: await fn() };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Something went wrong." };
  } finally {
    clearRaceCaches();
  }
}

const DAY_NAME: Record<Day, string> = { MO: "Mon", TU: "Tue", WE: "Wed", TH: "Thu", FR: "Fri", SA: "Sat", SU: "Sun" };

export const actions = {
  start: (id: string, name: string) =>
    attempt(async () => {
      await startRace(id);
      return `${name} is starting. It stays on until the next scheduled race.`;
    }),

  backToSchedule: () =>
    attempt(async () => {
      const now = scheduledNow(await listRaces());
      if (!now) return "Nothing is scheduled for now.";
      await startRace(now.race.id);
      return `Back on schedule: ${now.race.name} is starting.`;
    }),

  schedule: (id: string, name: string, picked: Day[], time: string) =>
    attempt(async () => {
      if (!/^\d{2}:\d{2}$/.test(time)) throw new Error("Pick a start time.");
      const days = WEEK.filter((d) => picked.includes(d));
      if (days.length === 0) {
        await clearSchedule(id);
        return `${name} is off the schedule.`;
      }
      await setWeeklySchedule(id, days, time);
      return `${name} now starts every ${days.map((d) => DAY_NAME[d]).join(", ")} at ${time}.`;
    }),

  unschedule: (id: string, name: string) =>
    attempt(async () => {
      await clearSchedule(id);
      return `${name} is off the schedule.`;
    }),

  setup: (setup: RaceSetup, start: boolean) =>
    attempt(async () => {
      if (!setup.practice && !setup.qualify && !setup.race) throw new Error("Turn on at least one session.");
      if (setup.raceIn === "Laps" && setup.race > 100) throw new Error("A race can be 100 laps at most.");
      const id = await saveRace(setup);
      if (!start) return `${setup.name} is saved. Start it or schedule it below.`;
      await startRace(id);
      return `${setup.name} is starting. It stays on until the next scheduled race.`;
    }),

  upload: async (kind: ContentKind, entries: UploadEntry[], wait = true): Promise<UploadResult> => {
    const MAX_FILE_BYTES = 50 * 1024 * 1024;
    const MAX_TOTAL_BYTES = 150 * 1024 * 1024;
    try {
      const valid = new Map<string, UploadEntry>();
      const folders = new Set<string>();
      let totalBytes = 0;
      for (const entry of entries) {
        const parsed = parseContentPath(entry.path, kind);
        if (!parsed) continue;
        if (entry.file.size > MAX_FILE_BYTES) {
          return { ok: false, message: `${parsed.normalized} is larger than 50 MB.` };
        }
        totalBytes += entry.file.size;
        if (totalBytes > MAX_TOTAL_BYTES) {
          return { ok: false, message: "That upload batch is larger than 150 MB. Upload one car or track at a time." };
        }
        folders.add(parsed.folder);
        valid.set(parsed.normalized, { path: parsed.normalized, file: entry.file });
      }
      if (valid.size === 0) {
        return {
          ok: false,
          message: kind === "cars"
            ? "No car server files were found (expected data.acd, data/, tyres.ini, ui/ui_car.json, or skins)."
            : "No track server files were found (expected models*.ini, data/*.ini, map.png, or ui/).",
        };
      }
      const list = [...valid.values()];
      const folderList = [...folders];
      await uploadContent(kind, list);
      clearRaceCaches();
      const ready = wait ? await waitForContent(kind, folderList) : false;
      if (ready) clearRaceCaches();
      const label = kind === "cars" ? (folderList.length === 1 ? "car" : "cars") : (folderList.length === 1 ? "track" : "tracks");
      const names = folderList.join(", ");
      return {
        ok: true,
        kind,
        folders: folderList,
        ready,
        fileCount: list.length,
        message: ready
          ? `Uploaded ${label} ${names} (${list.length} server files). Ready to race!`
          : `Uploaded ${label} ${names} (${list.length} server files). The server panel refreshes its list within 30 seconds.`,
      };
    } catch (err) {
      return { ok: false, message: err instanceof Error ? err.message : "Upload failed." };
    } finally {
      clearRaceCaches();
    }
  },
};
