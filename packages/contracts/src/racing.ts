// Racing data: lap records, drivers, server status, race modes and what to install.
import { z } from "zod";

export const LapRecord = z.object({ name: z.string(), car: z.string(), ms: z.number(), at: z.string() });
export type LapRecord = z.infer<typeof LapRecord>;

export const TrackRecords = z.object({ track: z.string(), records: z.array(LapRecord) });
export type TrackRecords = z.infer<typeof TrackRecords>;

export const PanelDriver = z.object({
  name: z.string(),
  nation: z.string().nullable(),
  firstSeen: z.string(),
  lastSeen: z.string(),
  sessions: z.number(),
  /** Seconds spent driving. */
  driving: z.number(),
  km: z.number(),
  laps: z.number(),
  topSpeed: z.number(),
  favCar: z.string(),
});
export type PanelDriver = z.infer<typeof PanelDriver>;

/** Server status in a sentence's worth of numbers. Null wherever the server is off. */
export const LiveSummary = z.object({
  players: z.number(),
  maxPlayers: z.number(),
  track: z.string(),
  session: z.string(),
  minutesLeft: z.number().nullable(),
});
export type LiveSummary = z.infer<typeof LiveSummary>;

export const ContentSource = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("kunos") }),
  z.object({ kind: z.literal("mod"), by: z.string().nullable(), url: z.string().nullable() }),
]);
export type ContentSource = z.infer<typeof ContentSource>;

/** A car or track a driver needs installed, and where to get it. */
export const ContentItem = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["Car", "Track"]),
  source: ContentSource,
});
export type ContentItem = z.infer<typeof ContentItem>;

export const RaceEvent = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  game: z.string(),
  track: z.string(),
  carClass: z.string().nullable(),
  startsAt: z.string(),
  serverInfo: z.string().nullable(),
});
export type RaceEvent = z.infer<typeof RaceEvent>;

export const Roster = z.array(
  z.object({ id: z.string(), displayName: z.string(), raceNumber: z.number().nullable(), country: z.string().nullable() }),
);
export type Roster = z.infer<typeof Roster>;

/** A race the server can run, with what it needs. */
export const RaceMode = z.object({
  id: z.string(),
  name: z.string(),
  running: z.boolean(),
  trackName: z.string(),
  sessions: z.array(z.string()),
  cars: z.string(),
  slots: z.string(),
  content: z.array(ContentItem),
});
export type RaceMode = z.infer<typeof RaceMode>;

/** One scheduled start, as an ISO instant. Format it in `zone`. */
export const Start = z.object({ raceId: z.string(), name: z.string(), at: z.string() });
export type Start = z.infer<typeof Start>;
