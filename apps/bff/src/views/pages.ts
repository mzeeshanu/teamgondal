// One builder per page and tab. Each merges content (from the API) with live data (panels, servers,
// Discord) into the page's view model. Missing data becomes null so pages can say so politely.
import type {
  AboutPage, DiscordServerCard, DriversPage, HubPage, LeaderboardPage, LivePage, LiveSummary, PageKey, PageModel,
  RaceMode, RacesPage, ServerNow, Start, Tab,
} from "@tg/contracts";
import { orNull } from "../lib/cache";
import { contentItems } from "../sources/acContent";
import { scheduleZone, weekAhead } from "../sources/acPanel";
import { gondalStatus } from "../sources/acServer";
import { content as readContent, events as readEvents, roster as readRoster } from "../sources/api";
import { inviteServer } from "../sources/discord";
import { eliteLive, eliteRaces, eliteStats, eliteStatus, humanizeFolder, type EliteLive } from "../sources/elitePanel";
import { publicRaces, publicStats } from "../sources/gondalRaces";
import { lapTime } from "../sources/panelStats";
import { brand, brandAbout, clips, crew, mods, playlist, settingList, tabLink, videos } from "./brands";

export function eliteSummary(live: EliteLive | null): LiveSummary | null {
  if (!live) return null;
  const { status } = live;
  return { players: status.players, maxPlayers: status.maxPlayers, track: live.trackName, session: status.session, minutesLeft: status.minutesLeft };
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: scheduleZone, weekday: "short", hour: "numeric", minute: "2-digit" });

const start = (s: { race: { id: string; name: string }; at: Date }): Start => ({ raceId: s.race.id, name: s.race.name, at: s.at.toISOString() });

// ----- home (hub) -----

async function hub(tab: Tab): Promise<HubPage> {
  const content = await readContent();
  const b = brand(content, tab);
  const allClips = clips(content);
  const other = brand(content, tab === "gondal" ? "elite" : "gondal");
  const otherLink = { tab: other.key, name: other.name, avatar: other.avatar, ...tabLink(other) };

  if (tab === "gondal") {
    const [events, live, races, stats] = await Promise.all([orNull(readEvents()), gondalStatus(), publicRaces(), publicStats()]);
    const ahead = races ? weekAhead(races) : [];
    const running = races?.find((r) => r.running) ?? null;
    const mlinks = mods(content);
    const modCount = running
      ? contentItems(running.detail?.cars ?? [], { id: running.track, name: running.trackName }, mlinks).filter((c) => c.source.kind === "mod").length
      : 0;
    const next = ahead[0] ? start(ahead[0]) : null;
    const upcoming = (events ?? []).filter((e) => Date.parse(e.startsAt) >= Date.now()).length;
    const members = crew(content);
    return {
      tab,
      brand: b,
      clips: allClips,
      stats: [
        { value: String(members.length), label: "drivers" },
        { value: String(content.servers.length), label: "Discord servers" },
        { value: String(content.games.length), label: "games we race" },
      ],
      live,
      next,
      zone: scheduleZone,
      pitWall: null,
      ticker: content.ticker,
      records: stats?.records ?? null,
      races: [
        { label: "On now", value: running ? running.name : live ? live.track : "Server is off" },
        { label: "Session", value: live ? live.session : "—" },
        { label: "Next", value: next ? `${next.name}, ${when(next.at)}` : "Called on Discord" },
        { label: "Mods", value: running ? (modCount === 0 ? "None needed" : `${modCount} to install`) : "—" },
        ...(upcoming > 0 ? [{ label: "Calendar", value: `${upcoming} upcoming ${upcoming === 1 ? "event" : "events"}` }] : []),
      ],
      drivers: stats?.drivers ?? null,
      avatars: members.filter((m) => m.avatar).map((m) => ({ src: m.avatar!, name: m.name })),
      other: otherLink,
    };
  }

  const [now, stats, races] = await Promise.all([orNull(eliteLive()), orNull(eliteStats()), orNull(eliteRaces())]);
  const fastest = stats?.records[0];
  // Their tracks as set up today, so the ticker changes when he changes the server.
  const tracks = [...new Set((races ?? []).map((r) => r.trackName).filter(Boolean))];
  return {
    tab,
    brand: b,
    clips: allClips.filter((c) => c.credit === b.name),
    stats: [
      { value: stats ? String(stats.drivers.length) : "—", label: "drivers" },
      { value: races ? String(races.length) : "—", label: "race setups" },
      { value: stats ? String(stats.drivers.reduce((n, d) => n + d.laps, 0)) : "—", label: "laps driven" },
    ],
    live: eliteSummary(now),
    next: null,
    zone: scheduleZone,
    pitWall: [
      { label: "Drivers", value: now ? `${now.status.players} / ${now.status.maxPlayers}` : "Server is off" },
      { label: "Cars", value: now ? String(now.status.cars.length) : "—" },
      { label: "Fastest", value: fastest ? `${fastest.records[0].name}, ${lapTime(fastest.records[0].ms)}` : "No laps yet" },
    ],
    ticker: [...tracks, ...settingList(content, "ticker.elite")],
    records: stats?.records ?? null,
    races: [
      { label: "On now", value: now ? now.trackName : "Server is off" },
      { label: "Session", value: now ? now.status.session : "—" },
      { label: "Cars", value: now ? `${now.status.cars.length} to install` : "—" },
      { label: "Saved setups", value: races ? String(races.length) : "—" },
    ],
    drivers: stats?.drivers ?? null,
    avatars: [{ src: b.avatar, name: b.name }],
    other: otherLink,
  };
}

// ----- sections -----

async function leaderboard(tab: Tab): Promise<LeaderboardPage> {
  const content = await readContent();
  const stats = tab === "gondal" ? await publicStats() : await orNull(eliteStats());
  return { tab, brand: brand(content, tab), records: stats?.records ?? null };
}

async function drivers(tab: Tab): Promise<DriversPage> {
  const content = await readContent();
  const stats = tab === "gondal" ? await publicStats() : await orNull(eliteStats());
  return { tab, brand: brand(content, tab), drivers: stats?.drivers ?? null };
}

async function live(tab: Tab): Promise<LivePage> {
  const content = await readContent();
  if (tab === "gondal") return { tab, brand: brand(content, tab), now: null };
  const [now, status] = await Promise.all([orNull(eliteLive()), orNull(eliteStatus())]);
  const summary = eliteSummary(now);
  const serverNow: ServerNow | null =
    now && summary
      ? {
          live: summary,
          trackName: now.trackName,
          drivers: now.drivers,
          content: contentItems(
            now.content.filter((c) => c.type === "Car"),
            now.content.find((c) => c.type === "Track") ?? { id: now.status.track.split("-")[0], name: now.trackName },
            mods(content),
            status?.links ?? {},
          ),
          passwordProtected: now.status.passwordProtected,
        }
      : null;
  return { tab, brand: brand(content, tab), now: serverNow };
}

async function races(tab: Tab): Promise<RacesPage> {
  const content = await readContent();
  const mlinks = mods(content);
  if (tab === "gondal") {
    const [list, events] = await Promise.all([publicRaces(), orNull(readEvents())]);
    const modes: RaceMode[] | null =
      list?.map((r) => ({
        id: r.id,
        name: r.name,
        running: r.running,
        trackName: r.trackName,
        sessions: r.sessions,
        cars: r.cars,
        slots: r.slots,
        content: contentItems(r.detail?.cars ?? [], { id: r.track, name: r.trackName }, mlinks),
      })) ?? null;
    return { tab, brand: brand(content, tab), zone: scheduleZone, modes, ahead: list ? weekAhead(list).map(start) : [], events };
  }
  const [list, status] = await Promise.all([orNull(eliteRaces()), orNull(eliteStatus())]);
  const links = status?.links ?? {};
  const modes: RaceMode[] | null =
    list?.map((r) => ({
      id: r.id,
      name: r.trackName || r.name,
      running: r.running,
      trackName: r.trackName || humanizeFolder(r.track),
      sessions: r.sessions,
      cars: r.cars,
      slots: r.slots,
      content: contentItems(r.carList, { id: r.track, name: r.trackName || humanizeFolder(r.track) }, mlinks, links),
    })) ?? null;
  return { tab, brand: brand(content, tab), zone: scheduleZone, modes, ahead: [], events: null };
}

async function about(tab: Tab): Promise<AboutPage> {
  const content = await readContent();
  const b = brand(content, tab);
  const allVideos = videos(content);
  if (tab === "elite") {
    return { tab, brand: b, about: brandAbout(content, tab), crew: [], roster: null, servers: [], playlist: playlist(content), videos: allVideos.filter((v) => v.by === b.name), games: [] };
  }
  const [found, roster] = await Promise.all([Promise.all(content.servers.map((s) => inviteServer(s.invite))), orNull(readRoster())]);
  const servers: DiscordServerCard[] = content.servers.map((s, i) => ({
    invite: s.invite,
    name: found[i]?.name ?? s.fallbackName,
    icon: found[i]?.icon ?? null,
    blurb: s.blurb,
    primary: s.isPrimary,
  }));
  return {
    tab,
    brand: b,
    about: brandAbout(content, tab),
    crew: crew(content),
    roster,
    servers,
    playlist: playlist(content),
    videos: allVideos,
    games: content.games.map((g) => ({ name: g.name, detail: g.detail })),
  };
}

const builders: { [K in PageKey]: (tab: Tab) => Promise<PageModel<K>> } = { hub, leaderboard, drivers, live, races, about };

export const buildPage = <K extends PageKey>(page: K, tab: Tab) => builders[page](tab) as Promise<PageModel<K>>;
export const isPageKey = (v: string): v is PageKey => v in builders;
