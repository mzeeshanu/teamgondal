// One view model per page. Content plus live data, shaped for the page. No styling, no copy that
// only exists to label the UI (that belongs to the web app).
import { z } from "zod";
import { Brand, CrewMember, DiscordServerCard, Game, HeroClip, Playlist, Video } from "./content";
import { ContentItem, LiveSummary, PanelDriver, RaceEvent, RaceMode, Roster, Start, TrackRecords } from "./racing";

const TabKey = z.enum(["gondal", "elite"]);
const Row = z.object({ label: z.string(), value: z.string() });

export const HubPage = z.object({
  tab: TabKey,
  brand: Brand,
  clips: z.array(HeroClip),
  /** Headline numbers under the hero title. */
  stats: z.array(Row),
  live: LiveSummary.nullable(),
  /** The next scheduled start; format `at` in `zone`. */
  next: Start.nullable(),
  zone: z.string(),
  /** Facts for the hero's side panel when the tab has no live tower (Elite). */
  pitWall: z.array(Row).nullable(),
  ticker: z.array(z.string()),
  records: z.array(TrackRecords).nullable(),
  races: z.array(Row),
  drivers: z.array(PanelDriver).nullable(),
  avatars: z.array(z.object({ src: z.string(), name: z.string() })),
  other: z.object({ tab: TabKey, name: z.string(), avatar: z.string(), href: z.string(), external: z.boolean() }),
});
export type HubPage = z.infer<typeof HubPage>;

export const LeaderboardPage = z.object({ tab: TabKey, brand: Brand, records: z.array(TrackRecords).nullable() });
export type LeaderboardPage = z.infer<typeof LeaderboardPage>;

export const DriversPage = z.object({ tab: TabKey, brand: Brand, drivers: z.array(PanelDriver).nullable() });
export type DriversPage = z.infer<typeof DriversPage>;

/** What's on a server right now, read from it directly (Elite: their setup changes by hand). */
export const ServerNow = z.object({
  live: LiveSummary,
  trackName: z.string(),
  drivers: z.array(z.object({ name: z.string(), car: z.string() })),
  content: z.array(ContentItem),
  /** Joining needs a password (handed out on their Discord). */
  passwordProtected: z.boolean(),
});
export type ServerNow = z.infer<typeof ServerNow>;

export const LivePage = z.object({
  tab: TabKey,
  brand: Brand,
  /** Null when the server is off. Our own tab polls the live feed in the browser instead. */
  now: ServerNow.nullable(),
});
export type LivePage = z.infer<typeof LivePage>;

export const RacesPage = z.object({
  tab: TabKey,
  brand: Brand,
  zone: z.string(),
  modes: z.array(RaceMode).nullable(),
  ahead: z.array(Start),
  events: z.array(RaceEvent).nullable(),
});
export type RacesPage = z.infer<typeof RacesPage>;

export const AboutPage = z.object({
  tab: TabKey,
  brand: Brand,
  /** Paragraphs separated by a blank line; links written as [text](https://...). */
  about: z.string(),
  crew: z.array(CrewMember),
  roster: Roster.nullable(),
  servers: z.array(DiscordServerCard),
  playlist: Playlist.nullable(),
  videos: z.array(Video),
  games: z.array(Game),
});
export type AboutPage = z.infer<typeof AboutPage>;

export const pageSchemas = {
  hub: HubPage,
  leaderboard: LeaderboardPage,
  drivers: DriversPage,
  live: LivePage,
  races: RacesPage,
  about: AboutPage,
} as const;
export type PageKey = keyof typeof pageSchemas;
export type PageModel<K extends PageKey> = z.infer<(typeof pageSchemas)[K]>;
