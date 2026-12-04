/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { HubPage } from "@tg/contracts";
import { HeroVideo } from "./HeroVideo";
import { JoinRaceButton } from "./JoinRaceButton";
import { LiveTower } from "./LiveTower";
import { PlatformIcon } from "./PlatformIcon";
import { startTime } from "@/format";

const shade =
  "pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(12,13,15,.92)_0%,rgba(12,13,15,.6)_45%,rgba(12,13,15,.15)_100%),linear-gradient(180deg,rgba(12,13,15,.4)_0%,rgba(12,13,15,0)_30%,rgba(12,13,15,0)_60%,#0c0d0f_100%)]";

/** The top of both homes: clips behind the brand, how to join, headline numbers and what's on now. */
export function HomeHero({ page }: { page: HubPage }) {
  const { brand, clips, live, tab } = page;
  const poster = clips[0]?.name ?? brand.poster;
  const [first, ...rest] = brand.name.split(" ");
  const join = live ? { track: live.track, players: live.players, maxPlayers: live.maxPlayers } : null;
  return (
    <section
      className="@container relative flex min-h-[600px] items-end overflow-hidden bg-ink bg-cover bg-center md:min-h-[680px]"
      style={poster ? { backgroundImage: `url(/clips/${poster}.jpg)` } : undefined}
    >
      {clips.length > 0 && <HeroVideo clips={clips} />}
      <div className={shade} aria-hidden="true" />
      <div className="relative grid w-full items-end gap-10 px-4 pt-28 pb-12 md:px-8 xl:px-12 @4xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="@container min-w-0">
          {tab === "elite" ? (
            <div className="flex items-center gap-4">
              <img src={brand.avatar} alt="" className="h-14 w-14 rounded-full border-2 border-racing bg-white object-cover" />
              <p className="kicker">{brand.tagline}</p>
            </div>
          ) : (
            <p className="kicker">{brand.tagline}</p>
          )}
          {/* Sized by its column, not the screen (the tower rail and the panel beside it change that width), so the
              longest word ("Gondal", "Automotive") never breaks. The panel moves below once the hero is too narrow. */}
          <h1
            className={`font-display mt-4 leading-[0.86] font-black ${
              tab === "elite" ? "text-[min(4.5rem,10cqi)]" : "text-[min(6rem,16cqi)]"
            }`}
          >
            {first}
            <br />
            <span className="text-racing">{rest.join(" ")}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-cream/80">{brand.bio}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={tab === "gondal" ? "/discord" : brand.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-racing px-6 py-3 font-bold text-ink hover:brightness-110"
            >
              <PlatformIcon name="discord" /> Join the Discord
            </a>
            <JoinRaceButton href={brand.joinUrl} live={join} />
            {brand.ownSite && (
              <a
                href={brand.ownSite}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-line bg-ink/40 px-6 py-3 font-bold backdrop-blur hover:border-cream"
              >
                Their website →
              </a>
            )}
          </div>
          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
            {page.stats.map((s) => (
              <div key={s.label}>
                <dd className="font-display text-3xl font-black">{s.value}</dd>
                <dt className="font-mono text-[11px] tracking-widest text-muted uppercase">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
        {page.pitWall ? (
          <PitWall page={page} />
        ) : (
          <LiveTower
            status={live ? { track: live.track, session: live.session, players: live.players, maxPlayers: live.maxPlayers } : null}
            next={page.next ? { name: page.next.name, when: startTime(page.next.at, page.zone) } : null}
          />
        )}
      </div>
    </section>
  );
}

/** Server facts beside the hero, for a tab whose live timing isn't public. */
function PitWall({ page }: { page: HubPage }) {
  const { live } = page;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-panel/85 font-mono text-[13px] backdrop-blur">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 text-[11px] tracking-widest uppercase">
        {live ? (
          <span className="flex shrink-0 items-center gap-2 font-bold whitespace-nowrap text-green-400">
            <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_10px] shadow-green-500" aria-hidden="true" />
            {live.players > 0 ? "Live" : "Online"} · {live.session}
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-2 font-bold whitespace-nowrap text-muted">
            <span className="h-2 w-2 rounded-full bg-muted" aria-hidden="true" /> Offline
          </span>
        )}
        <span className="min-w-0 truncate text-right text-muted">{live?.track}</span>
      </div>
      <dl>
        {(page.pitWall ?? []).map((row) => (
          <div key={row.label} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 border-b border-line px-4 py-2.5">
            <dt className="text-[11px] tracking-widest text-muted uppercase">{row.label}</dt>
            <dd className="truncate font-sans font-semibold text-cream">{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between px-4 py-3 text-[11px] tracking-wider uppercase">
        <span className="truncate text-muted">{live ? `${live.players} / ${live.maxPlayers} drivers` : "Assetto Corsa"}</span>
        <Link href="/elite/live" className="shrink-0 font-bold text-racing hover:underline">
          Live timing →
        </Link>
      </div>
    </div>
  );
}
