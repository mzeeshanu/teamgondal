import { EventCard } from "@/components/EventCard";
import { RaceServer } from "@/components/RaceServer";
import { PlatformIcon } from "@/components/PlatformIcon";
import { HeroVideo } from "@/components/HeroVideo";
import { JoinRaceButton } from "@/components/JoinRaceButton";
import { LiveTower } from "@/components/LiveTower";
import { Chapter } from "@/components/Headings";
import { CrewRow, CrewVideoGrid, PlaylistPlayer, ServerCard, Ticker } from "@/components/CommunityBlocks";
import { scheduleZone, weekAhead } from "@/lib/acPanel";
import { acServer, getAcServerStatus } from "@/lib/acServer";
import { api } from "@/lib/api";
import { heroClips } from "@/lib/clips";
import { crew, crewVideos, featuredPlaylist, games, servers, tickerItems } from "@/lib/crew";
import { getInviteServer } from "@/lib/discord";
import { publicRaces } from "@/lib/races";
import { site } from "@/lib/site";

// Prerendered without data at build time; refreshed from the API at runtime.
export const revalidate = 60;

const whenFormat = (at: Date) =>
  at.toLocaleString("en-US", { timeZone: scheduleZone, weekday: "short", hour: "numeric", minute: "2-digit" });

export default async function Home() {
  const [events, serverInfo, raceServer, races] = await Promise.all([
    api.upcomingEvents().then((e) => e?.slice(0, 3) ?? []),
    Promise.all(servers.map((s) => getInviteServer(s.invite))),
    getAcServerStatus(),
    publicRaces(),
  ]);
  const ahead = races ? weekAhead(races) : [];
  const running = races?.find((r) => r.running) ?? null;
  const week = [
    ...(running ? [{ key: `on-${running.id}`, when: "On now", name: running.name, detail: running.trackName, on: true }] : []),
    ...ahead.map((a) => ({
      key: `${a.race.id}-${a.at.toISOString()}`,
      when: whenFormat(a.at),
      name: a.race.name,
      detail: a.race.trackName,
      on: false,
    })),
  ]
    // One card per race: the soonest slot for each.
    .filter((w, i, all) => all.findIndex((x) => x.name === w.name) === i)
    .slice(0, 3);
  const next = ahead[0] ? { name: ahead[0].race.name, when: whenFormat(ahead[0].at) } : null;

  return (
    <>
      <section
        className="relative flex min-h-[600px] items-end overflow-hidden bg-ink bg-cover bg-center md:min-h-[680px]"
        style={{ backgroundImage: `url(/clips/${heroClips[0].name}.jpg)` }}
      >
        <HeroVideo clips={heroClips} />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(12,13,15,.92)_0%,rgba(12,13,15,.6)_45%,rgba(12,13,15,.15)_100%),linear-gradient(180deg,rgba(12,13,15,.4)_0%,rgba(12,13,15,0)_30%,rgba(12,13,15,0)_60%,#0c0d0f_100%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-end gap-10 px-4 pt-28 pb-12 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="min-w-0">
            <p className="kicker">{site.tagline}</p>
            <h1 className="font-display mt-4 text-6xl leading-[0.86] font-black sm:text-7xl md:text-8xl">
              Team
              <br />
              <span className="text-racing">Gondal</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-cream/80">
              Race nights, convoys and a crew to chase lap times with. Started by techyGondal, built for every driver
              who wants a team to race for.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="/discord"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-racing px-6 py-3 font-bold text-ink hover:bg-yellow-300"
              >
                <PlatformIcon name="discord" /> Join the Discord
              </a>
              <JoinRaceButton
                href={acServer.joinUrl}
                live={
                  raceServer
                    ? { track: raceServer.track, players: raceServer.players, maxPlayers: raceServer.maxPlayers }
                    : null
                }
              />
            </div>
            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
              {[
                { value: crew.length, label: "drivers" },
                { value: servers.length, label: "Discord servers" },
                { value: games.length, label: "games we race" },
              ].map((s) => (
                <div key={s.label}>
                  <dd className="font-display text-3xl font-black">{s.value}</dd>
                  <dt className="font-mono text-[11px] tracking-widest text-muted uppercase">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>
          <LiveTower
            status={
              raceServer
                ? {
                    track: raceServer.track,
                    session: raceServer.session,
                    players: raceServer.players,
                    maxPlayers: raceServer.maxPlayers,
                  }
                : null
            }
            next={next}
          />
        </div>
      </section>

      <Ticker items={tickerItems} />

      <div className="h-12" />

      <Chapter id="server" num="01" label="Race server" title="Our Assetto Corsa server" action={{ href: "/races", label: "Schedule and mods" }}>
        <RaceServer status={raceServer} />
        {week.length > 0 && (
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {week.map((w) => (
              <li
                key={w.key}
                className={`rounded-lg border border-line bg-panel px-4 py-3 ${w.on ? "border-l-[3px] border-l-racing" : ""}`}
              >
                <p className={`font-mono text-[11px] tracking-widest uppercase ${w.on ? "text-racing" : "text-muted"}`}>{w.when}</p>
                <p className="font-display mt-1 text-base leading-tight font-extrabold [font-stretch:110%]">{w.name}</p>
                <p className="text-sm text-muted">{w.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </Chapter>

      <Chapter id="crew" num="02" label="The drivers" title="Meet the crew" action={{ href: "/crew", label: "Crew & socials" }}>
        <ul className="border-t border-line">
          {crew.map((m) => (
            <CrewRow key={m.name} member={m} />
          ))}
        </ul>
      </Chapter>

      <Chapter num="03" label="Discord" title="Join a server">
        <div className="grid gap-4 md:grid-cols-2">
          {servers.map((s, i) => (
            <ServerCard
              key={s.invite}
              invite={s.invite}
              server={serverInfo[i]}
              fallbackName={s.fallbackName}
              blurb={s.blurb}
              primary={s.primary}
            />
          ))}
        </div>
      </Chapter>

      <Chapter num="04" label="Watch" title="Watch us race" action={{ href: site.links.youtube, label: "More on YouTube", external: true }}>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
          <PlaylistPlayer id={featuredPlaylist.id} title={featuredPlaylist.title} />
          <p className="text-muted">
            Now playing: <span className="font-semibold text-cream">{featuredPlaylist.title}</span>, the crew on the road
            together, filmed by Elite Automotive Club.
          </p>
        </div>
        <div className="mt-10">
          <CrewVideoGrid videos={crewVideos} />
        </div>
      </Chapter>

      <Chapter num="05" label="On the calendar" title="Upcoming events" action={{ href: "/events", label: "All events" }}>
        {events.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-dashed border-line p-8">
            <p className="text-muted">No events scheduled yet. Race nights are called on Discord first.</p>
            <a
              href="/discord"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-line px-4 py-2 text-sm font-bold hover:border-[#5865f2]"
            >
              <PlatformIcon name="discord" className="h-4 w-4" /> Get notified
            </a>
          </div>
        )}
      </Chapter>

      <Chapter num="06" label="Where you'll find us" title="What we race">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((g, i) => (
            <li key={g.name} className="rounded-xl border border-line bg-panel p-5">
              <p className="font-mono text-[11px] tracking-widest text-muted">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="font-display mt-1 text-lg leading-tight font-extrabold text-racing [font-stretch:110%]">{g.name}</h3>
              <p className="mt-2 text-sm text-muted">{g.detail}</p>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            { title: "Race nights", body: "Regular lobbies on our own Assetto Corsa server. Show up, race clean, have fun." },
            { title: "Leagues", body: "Championships with standings, so every round counts." },
            { title: "Community", body: "Setups, tips and banter on Discord with drivers of every level." },
          ].map((f) => (
            <div key={f.title} className="border-l-2 border-line py-1 pl-4">
              <h3 className="font-bold text-cream">{f.title}</h3>
              <p className="mt-1 text-sm text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </Chapter>
    </>
  );
}
