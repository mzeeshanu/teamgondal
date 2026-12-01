"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { clearSchedule, listRaces, scheduledNow, setWeeklySchedule, startRace, WEEK, type Day } from "@/lib/acPanel";
import { isRaceControlAdmin, signInRaceControl, signOutRaceControl } from "@/lib/raceControlAuth";

function done(message: string, ok = true): never {
  revalidateTag("ac-races");
  revalidatePath("/races");
  redirect(`/race-control?${ok ? "ok" : "error"}=${encodeURIComponent(message)}`);
}

async function guard() {
  if (!(await isRaceControlAdmin())) redirect("/race-control");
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

export async function signIn(form: FormData) {
  const ok = await signInRaceControl(String(form.get("key") ?? ""));
  redirect(ok ? "/race-control" : "/race-control?error=That%20key%20is%20not%20right.");
}

export async function signOut() {
  await signOutRaceControl();
  redirect("/race-control");
}

export async function startNow(form: FormData) {
  await guard();
  const id = String(form.get("id"));
  const name = String(form.get("name") ?? "the race");
  await attempt(async () => {
    await startRace(id);
    return `${name} is starting. It stays on until the next scheduled race.`;
  });
}

export async function backToSchedule() {
  await guard();
  await attempt(async () => {
    const now = scheduledNow(await listRaces());
    if (!now) return "Nothing is scheduled for now.";
    await startRace(now.race.id);
    return `Back on schedule: ${now.race.name} is starting.`;
  });
}

export async function saveSchedule(form: FormData) {
  await guard();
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
  await guard();
  const id = String(form.get("id"));
  const name = String(form.get("name") ?? "the race");
  await attempt(async () => {
    await clearSchedule(id);
    return `${name} is off the schedule.`;
  });
}
