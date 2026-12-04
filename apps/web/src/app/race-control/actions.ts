"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { days, type ActionResult, type Day } from "@tg/contracts";
import { bff } from "@/data/bff";

// Anyone who can open /race-control can use these. They go to the BFF over the private network;
// the BFF holds the panel login and clears its race caches after every change.

function done(result: ActionResult): never {
  revalidatePath("/races");
  revalidatePath("/");
  redirect(`/race-control?${result.ok ? "ok" : "error"}=${encodeURIComponent(result.message)}`);
}

const ref = (form: FormData) => ({ id: String(form.get("id") ?? ""), name: String(form.get("name") ?? "the race") });

export async function startNow(form: FormData) {
  done(await bff.action("/v1/race-control/start", ref(form)));
}

export async function backToSchedule() {
  done(await bff.action("/v1/race-control/back-to-schedule"));
}

export async function saveSchedule(form: FormData) {
  const picked = form.getAll("days").map(String);
  const chosen = days.filter((d) => picked.includes(d)) as Day[];
  done(await bff.action("/v1/race-control/schedule", { ...ref(form), days: chosen, time: String(form.get("time") ?? "") }));
}

export async function unschedule(form: FormData) {
  done(await bff.action("/v1/race-control/unschedule", ref(form)));
}

const num = (form: FormData, key: string) => Math.round(Number(form.get(key) || 0));

/** Saves a race from the setup form, and starts it when the Start button was pressed. */
export async function setUpRace(form: FormData) {
  const [track, layout = ""] = String(form.get("track") ?? "").split("|");
  const setup = {
    name: String(form.get("name") ?? "").trim().replace(/\s+/g, " "),
    track,
    layout,
    cars: [...new Set(form.getAll("cars").map(String))],
    practice: num(form, "practice"),
    qualify: num(form, "qualify"),
    race: num(form, "race"),
    raceIn: form.get("raceIn") === "Time" ? "Time" : "Laps",
    timeOfDay: String(form.get("timeOfDay") ?? "14:00"),
  };
  done(await bff.action("/v1/race-control/setup", { setup, start: form.get("intent") === "start" }));
}
