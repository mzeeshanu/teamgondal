// Race control: read the panel live (no caches) and run its actions. Every action clears the cached
// race lists so public pages show the change on their next render.
import type { ActionResult, Day, RaceControlPage, RaceSetup } from "@tg/contracts";
import {
  catalog, clearSchedule, listRaces, panelConfigured, saveRace, scheduledNow, scheduleZone, setWeeklySchedule, startRace, weekAhead, WEEK,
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
};
