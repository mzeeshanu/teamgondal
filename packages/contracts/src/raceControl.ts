// Race control: run our server's race modes and weekly schedule. Read and write through the BFF.
import { z } from "zod";
import { LiveSummary, Start } from "./racing";

export const days = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const;
export const Day = z.enum(days);
export type Day = z.infer<typeof Day>;

export const RcRace = z.object({
  id: z.string(),
  name: z.string(),
  running: z.boolean(),
  trackName: z.string(),
  cars: z.string(),
  sessions: z.array(z.string()),
  timeOfDay: z.string(),
  slots: z.string(),
  /** Weekly rule in local days and time, when the race repeats on set days. */
  schedule: z.object({ days: z.array(Day), time: z.string() }).nullable(),
  /** A schedule made in the panel by hand that isn't a simple weekly rule. */
  otherSchedule: z.boolean(),
});
export type RcRace = z.infer<typeof RcRace>;

export const RaceSetup = z.object({
  name: z.string().trim().min(1).max(60),
  track: z.string(),
  layout: z.string(),
  cars: z.array(z.string()).min(1).max(30),
  practice: z.number().int().min(0).max(1440),
  qualify: z.number().int().min(0).max(120),
  race: z.number().int().min(0).max(180),
  raceIn: z.enum(["Laps", "Time"]),
  timeOfDay: z.string().regex(/^\d{2}:\d{2}$/),
});
export type RaceSetup = z.infer<typeof RaceSetup>;

export const Catalog = z.object({
  tracks: z.array(z.object({ track: z.string(), layout: z.string(), name: z.string(), slots: z.number() })),
  cars: z.array(z.object({ id: z.string(), name: z.string() })),
  maxClients: z.number(),
});
export type Catalog = z.infer<typeof Catalog>;

export const RaceControlPage = z.discriminatedUnion("state", [
  z.object({ state: z.literal("unconfigured") }),
  z.object({ state: z.literal("unreachable"), error: z.string() }),
  z.object({
    state: z.literal("ready"),
    zone: z.string(),
    races: z.array(RcRace),
    catalog: Catalog,
    setup: RaceSetup.omit({ name: true }),
    status: LiveSummary.nullable(),
    planned: Start.nullable(),
    ahead: z.array(Start),
  }),
]);
export type RaceControlPage = z.infer<typeof RaceControlPage>;

/** Every race control action answers with a sentence for the person who pressed the button. */
export const ActionResult = z.object({ ok: z.boolean(), message: z.string() });
export type ActionResult = z.infer<typeof ActionResult>;

export const ScheduleRequest = z.object({ id: z.string(), name: z.string(), days: z.array(Day), time: z.string() });
export const RaceRef = z.object({ id: z.string(), name: z.string() });
export const SetupRequest = z.object({ setup: RaceSetup, start: z.boolean() });
