import { HubTiles, OtherTabStrip } from "@/components/Hub";
import { PlatformIcon } from "@/components/PlatformIcon";
import { HeroVideo } from "@/components/HeroVideo";
import { JoinRaceButton } from "@/components/JoinRaceButton";
import { LiveTower } from "@/components/LiveTower";
import { Ticker } from "@/components/CommunityBlocks";
import { contentSource } from "@/lib/acContent";
import { scheduleZone, weekAhead } from "@/lib/acPanel";
import { acServer, getAcServerStatus } from "@/lib/acServer";
import { api } from "@/lib/api";
import { heroClips } from "@/lib/clips";
import { crew, games, servers, tickerItems } from "@/lib/crew";
import { publicRaces, publicStats } from "@/lib/races";
import { site } from "@/lib/site";

// Prerendered without data at build time; refreshed from the API at runtime.
export const revalidate = 60;

const whenFormat = (at: Date) =>
  at.toLocaleString("en-US", { timeZone: scheduleZone, weekday: "short", hour: "numeric", minute: "2-digit" });

export default async function Home() {
  const [events, raceServer, races, stats] = await Promise.all([
    api.upcomingEvents().then((e) => e ?? []),
    getAcServerStatus(),
    publicRaces(),
    publicStats(),
  ]);
  const ahead = races ? weekAhead(races) : [];
  const running = races?.find((r) => r.running) ?? null;
  const mods = running
    ? [...(running.detail?.cars ?? []).map((c) => c.id), running.track].filter((id) => contentSource(id).kind === "mod").length
    : 0;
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

      <HubTiles
        tab="gondal"
        records={stats?.records ?? null}
        races={[
          { label: "On now", value: running ? running.name : raceServer ? raceServer.track : "Server is off" },
          { label: "Session", value: raceServer ? raceServer.session : "—" },
          { label: "Next", value: next ? `${next.name}, ${next.when}` : "Called on Discord" },
          { label: "Mods", value: running ? (mods === 0 ? "None needed" : `${mods} to install`) : "—" },
          ...(events.length > 0 ? [{ label: "Calendar", value: `${events.length} upcoming ${events.length === 1 ? "event" : "events"}` }] : []),
        ]}
        live={raceServer ? { players: raceServer.players, maxPlayers: raceServer.maxPlayers, track: raceServer.track } : null}
        drivers={stats?.drivers ?? null}
        about={{
          avatars: crew.filter((m) => m.avatar).map((m) => ({ src: m.avatar!, name: m.name })),
          blurb: "The crew and their channels, our Discord servers, videos and what we race.",
          open: "Crew, socials and Discord",
        }}
        joinUrl={acServer.joinUrl}
      />

      <OtherTabStrip tab="gondal" />
    </>
  );
}
