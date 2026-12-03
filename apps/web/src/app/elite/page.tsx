import type { Metadata } from "next";
import Link from "next/link";
import { Ticker } from "@/components/CommunityBlocks";
import { HubTiles, OtherTabStrip } from "@/components/Hub";
import { HeroVideo } from "@/components/HeroVideo";
import { JoinRaceButton } from "@/components/JoinRaceButton";
import { PlatformIcon } from "@/components/PlatformIcon";
import { heroClips } from "@/lib/clips";
import { elite } from "@/lib/elite";
import { eliteLive, eliteRaces, eliteStats } from "@/lib/elitePanel";
import { lapTime } from "@/lib/panelStats";

export const metadata: Metadata = {
  title: "Elite Automotive Club",
  description:
    "Elite Automotive Club: their Assetto Corsa server, leaderboard, race setups and the mods to download, their drivers and videos, and how to join.",
};
// He changes the setup by hand, so render often.
export const revalidate = 15;

const clips = heroClips.filter((c) => c.credit === elite.name);

export default async function EliteHome() {
  const [live, stats, races] = await Promise.all([eliteLive(), eliteStats(), eliteRaces()]);
  const fastest = stats?.records[0];
  // Their tracks as they are set up today, so the band changes when he changes the server.
  const tracks = [...new Set((races ?? []).map((r) => r.trackName).filter(Boolean))];
  const ticker = [...tracks, "Cinematic runs", "Car meets", "Techy Gondal Convoy"];

  return (
    <>
      <section
        className="relative flex min-h-[560px] items-end overflow-hidden bg-ink bg-cover bg-center md:min-h-[640px]"
        style={{ backgroundImage: `url(/clips/${clips[0].name}.jpg)` }}
      >
        <HeroVideo clips={clips} />
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(12,13,15,.92)_0%,rgba(12,13,15,.6)_45%,rgba(12,13,15,.15)_100%),linear-gradient(180deg,rgba(12,13,15,.4)_0%,rgba(12,13,15,0)_30%,rgba(12,13,15,0)_60%,#0c0d0f_100%)]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-end gap-10 px-4 pt-28 pb-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0">
            <div className="flex items-center gap-4">
              <img src={elite.avatar} alt="" className="h-14 w-14 rounded-full border-2 border-racing bg-white object-cover" />
              <p className="kicker">Friends of the team</p>
            </div>
            <h1 className="font-display mt-5 text-[min(3rem,calc((100vw_-_2rem)/9.4))] leading-[0.88] font-black sm:text-6xl md:text-7xl">
              Elite
              <br />
              <span className="text-racing">Automotive Club</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-cream/80">{elite.bio}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={elite.discordInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-racing px-6 py-3 font-bold text-ink hover:bg-yellow-300"
              >
                <PlatformIcon name="discord" /> Join the Discord
              </a>
              <JoinRaceButton
                href={elite.server.joinUrl}
                live={live ? { track: live.trackName, players: live.status.players, maxPlayers: live.status.maxPlayers } : null}
              />
              {elite.ownSite && (
                <a
                  href={elite.ownSite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-line bg-ink/40 px-6 py-3 font-bold backdrop-blur hover:border-cream"
                >
                  Their website →
                </a>
              )}
            </div>
            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
              {[
                { value: stats?.drivers.length ?? "—", label: "drivers" },
                { value: races?.length ?? "—", label: "race setups" },
                { value: stats ? stats.drivers.reduce((n, d) => n + d.laps, 0) : "—", label: "laps driven" },
              ].map((s) => (
                <div key={s.label}>
                  <dd className="font-display text-3xl font-black">{s.value}</dd>
                  <dt className="font-mono text-[11px] tracking-widest text-muted uppercase">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>

          <div className="overflow-hidden rounded-xl border border-line bg-panel/85 font-mono text-[13px] backdrop-blur">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 text-[11px] tracking-widest uppercase">
              {live ? (
                <span className="flex shrink-0 items-center gap-2 font-bold whitespace-nowrap text-green-400">
                  <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_10px] shadow-green-500" aria-hidden="true" />
                  {live.status.drivers.length > 0 ? "Live" : "Online"} · {live.status.session}
                </span>
              ) : (
                <span className="flex shrink-0 items-center gap-2 font-bold whitespace-nowrap text-muted">
                  <span className="h-2 w-2 rounded-full bg-muted" aria-hidden="true" /> Offline
                </span>
              )}
              <span className="min-w-0 truncate text-right text-muted">{live?.trackName}</span>
            </div>
            <dl>
              {[
                { label: "Drivers", value: live ? `${live.status.players} / ${live.status.maxPlayers}` : "Server is off" },
                { label: "Cars", value: live ? String(live.status.cars.length) : "—" },
                {
                  label: "Fastest",
                  value: fastest ? `${fastest.records[0].name}, ${lapTime(fastest.records[0].ms)}` : "No laps yet",
                },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 border-b border-line px-4 py-2.5">
                  <dt className="text-[11px] tracking-widest text-muted uppercase">{row.label}</dt>
                  <dd className="truncate font-sans font-semibold text-cream">{row.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between px-4 py-3 text-[11px] tracking-wider uppercase">
              <span className="truncate text-muted">{live ? `${live.status.players} / ${live.status.maxPlayers} drivers` : "Assetto Corsa"}</span>
              <Link href="/elite/live" className="shrink-0 font-bold text-racing hover:underline">
                Live timing →
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Ticker items={ticker} />

      <HubTiles
        tab="elite"
        records={stats?.records ?? null}
        races={[
          { label: "On now", value: live ? live.trackName : "Server is off" },
          { label: "Session", value: live ? live.status.session : "—" },
          { label: "Cars", value: live ? `${live.status.cars.length} to install` : "—" },
          { label: "Saved setups", value: races ? String(races.length) : "—" },
        ]}
        live={live ? { players: live.status.players, maxPlayers: live.status.maxPlayers, track: live.trackName } : null}
        drivers={stats?.drivers ?? null}
        about={{
          avatars: [{ src: elite.avatar, name: elite.name }],
          blurb: "The club, its socials and videos, and their Discord.",
          open: "The club and Discord",
        }}
        joinUrl={elite.server.joinUrl}
      />

      <OtherTabStrip tab="elite" />
    </>
  );
}
