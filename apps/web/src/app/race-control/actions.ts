"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { clearSchedule, listRaces, saveRace, scheduledNow, setWeeklySchedule, startRace, WEEK, type Day } from "@/lib/acPanel";

// Anyone who can open /race-control can use these. The website signs in to the panel with
// AC_PANEL_USER and AC_PANEL_PASSWORD from its environment.

function done(message: string, ok = true): never {
  revalidateTag("ac-races");
  revalidatePath("/races");
  redirect(`/race-control?${ok ? "ok" : "error"}=${encodeURIComponent(message)}`);
}

async function attempt(fn: () => Promise<string>) {
  let message: string;
  try {
    message = await fn();
  } catch (err) {
    done(err instanceof Error ? err.message : "Something went wrong.", false);
  }
  done(message);
}

export async function startNow(form: FormData) {
  const id = String(form.get("id"));
  const name = String(form.get("name") ?? "the race");
  await attempt(async () => {
    await startRace(id);
    return `${name} is starting. It stays on until the next scheduled race.`;
  });
}

export async function backToSchedule() {
  await attempt(async () => {
    const now = scheduledNow(await listRaces());
    if (!now) return "Nothing is scheduled for now.";
    await startRace(now.race.id);
    return `Back on schedule: ${now.race.name} is starting.`;
  });
}

export async function saveSchedule(form: FormData) {
  const id = String(form.get("id"));
  const name = String(form.get("name") ?? "the race");
  const days = WEEK.filter((d) => form.getAll("days").includes(d)) as Day[];
  const time = String(form.get("time") ?? "");
  await attempt(async () => {
    if (!/^\d{2}:\d{2}$/.test(time)) throw new Error("Pick a start time.");
    if (days.length === 0) {
      await clearSchedule(id);
      return `${name} is off the schedule.`;
    }
    await setWeeklySchedule(id, days, time);
    const names: Record<string, string> = { MO: "Mon", TU: "Tue", WE: "Wed", TH: "Thu", FR: "Fri", SA: "Sat", SU: "Sun" };
    return `${name} now starts every ${days.map((d) => names[d]).join(", ")} at ${time}.`;
  });
}

export async function unschedule(form: FormData) {
  const id = String(form.get("id"));
  const name = String(form.get("name") ?? "the race");
  await attempt(async () => {
    await clearSchedule(id);
    return `${name} is off the schedule.`;
  });
}

const minutes = (form: FormData, key: string, max: number) => {
  const n = Math.round(Number(form.get(key) || 0));
  if (!Number.isFinite(n) || n < 0 || n > max) throw new Error(`${key[0].toUpperCase()}${key.slice(1)} must be between 0 and ${max}.`);
  return n;
};

/** Saves a race from the setup form, and starts it when the Start button was pressed. */
export async function setUpRace(form: FormData) {
  const start = form.get("intent") === "start";
  await attempt(async () => {
    const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
    if (!name || name.length > 60) throw new Error("Give the race a name of up to 60 characters.");
    const [track, layout = ""] = String(form.get("track") ?? "").split("|");
    const cars = [...new Set(form.getAll("cars").map(String))];
    if (cars.length === 0) throw new Error("Pick at least one car.");
    if (cars.length > 30) throw new Error("Pick 30 cars or fewer.");
    const raceIn = form.get("raceIn") === "Time" ? "Time" : "Laps";
    const setup = {
      name,
      track,
      layout,
      cars,
      practice: minutes(form, "practice", 1440),
      qualify: minutes(form, "qualify", 120),
      race: minutes(form, "race", raceIn === "Laps" ? 100 : 180),
      raceIn,
      timeOfDay: String(form.get("timeOfDay") ?? "14:00"),
    } as const;
    if (!setup.practice && !setup.qualify && !setup.race) throw new Error("Turn on at least one session.");
    if (!/^\d{2}:\d{2}$/.test(setup.timeOfDay)) throw new Error("Pick a time of day.");
    const id = await saveRace(setup);
    if (!start) return `${name} is saved. Start it or schedule it below.`;
    await startRace(id);
    return `${name} is starting. It stays on until the next scheduled race.`;
  });
}
