/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ApexG } from "./ApexG";
import type { HubPage } from "@tg/contracts";
import { sectionHref, sections, type SectionKey } from "@tg/contracts/routes";
import { hours, lapTime } from "@/format";

// Words on the tiles: UI copy, so it lives here and not in the content store.
const copy = {
  gondal: { where: "our", title: "The", races: "Schedule and mods", blurb: "The crew and their channels, our Discord servers, videos and what we race.", about: "Crew, socials and Discord" },
  elite: { where: "their", title: "Their", races: "Race setups and mods", blurb: "The club, its socials and videos, and their Discord.", about: "The club and Discord" },
} as const;

/**
 * The home page of both tabs below the hero: one tile per menu item, in menu order, each opening its
 * page. Same layout on both tabs; only the data changes.
 */
export function HubTiles({ page }: { page: HubPage }) {
  const { tab, records, races, live, drivers, avatars } = page;
  const joinUrl = page.brand.joinUrl;
  const t = copy[tab];
  const href = (key: SectionKey) => sectionHref(tab, key);
  const where = t.where;
  return (
    <section aria-labelledby="hub-title" className="px-4 md:px-8 xl:px-12 pt-12 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Same order as the menu</p>
          <h2 id="hub-title" className="font-display mt-3 text-3xl leading-[0.95] font-black md:text-4xl">
            {t.title} server at a glance
          </h2>
        </div>
        <p className="text-sm text-muted">Every tile opens its page.</p>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Tile k="live" href={href("live")} note="On the server now" open="Live timing" className="md:col-span-2">
          <div className="flex items-center gap-4">
            <svg width="96" height="78" viewBox="0 0 110 90" aria-hidden="true" className="shrink-0">
              <path d="M14 60 C 6 30, 30 8, 52 14 S 92 10, 98 34 S 80 82, 56 74 S 22 84, 14 60 Z" fill="none" stroke="var(--color-line)" strokeWidth="6" />
              <path d="M14 60 C 6 30, 30 8, 52 14" fill="none" stroke="var(--color-racing)" strokeWidth="3" />
            </svg>
            <div className="min-w-0">
              <p className="font-display text-4xl font-black">
                {live ? live.players : "—"}
                {live && <span className="text-xl text-muted"> / {live.maxPlayers}</span>}
              </p>
              <p className="mt-1 truncate text-sm text-muted">{live ? `on track · ${live.track}` : "Server is off"}</p>
            </div>
          </div>
        </Tile>

        <Tile k="races" href={href("races")} open={t.races}>
          <Rows rows={races} />
        </Tile>

        <Tile k="leaderboard" href={href("leaderboard")} note="All time, clean laps" open="Open leaderboard" className="md:col-span-2">
          {records && records.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {records.slice(0, 2).map((g) => (
                <div key={g.track} className="rounded-lg border border-line p-4">
                  <p className="truncate font-mono text-[11px] tracking-widest text-muted uppercase">{g.track}</p>
                  <ol className="mt-1">
                    {g.records.slice(0, 3).map((r, i) => (
                      <li key={`${r.name}-${r.ms}`} className="flex justify-between gap-3 border-t border-line py-2 text-sm first:border-t-0">
                        <span className="min-w-0 truncate">
                          <span className={`font-mono ${i === 0 ? "text-racing" : "text-muted"}`}>{i + 1}</span> {r.name}
                        </span>
                        <span className={`font-mono ${i === 0 ? "text-racing" : ""}`}>{lapTime(r.ms)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          ) : (
            <Empty>
              {records === null ? "The leaderboard can't be read right now." : `No laps on ${where} board yet.`}{" "}
              <a href={joinUrl} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
                Join the server
              </a>{" "}
              and set a clean lap.
            </Empty>
          )}
        </Tile>

        <Tile k="drivers" href={href("drivers")} note="Most time driven" open="All drivers">
          {drivers && drivers.length > 0 ? (
            <Rows rows={drivers.slice(0, 3).map((d) => ({ label: d.name, value: `${hours(d.driving)} driven` }))} strong="label" />
          ) : (
            <Empty>{drivers === null ? "The driver list can't be read right now." : "Nobody has driven here yet."}</Empty>
          )}
        </Tile>

        <Tile k="about" href={href("about")} open={t.about} className="lg:col-span-3">
          <div className="flex">
            {avatars.map((a, i) => (
              <img
                key={a.name}
                src={a.src}
                alt={a.name}
                title={a.name}
                className={`h-11 w-11 rounded-full border-2 border-ink bg-white object-cover ${i ? "-ml-2.5" : ""}`}
              />
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">{t.blurb}</p>
        </Tile>
      </div>
    </section>
  );
}

function Tile({
  k,
  href,
  note,
  open,
  className = "",
  children,
}: {
  k: SectionKey;
  href: string;
  note?: string;
  open: string;
  className?: string;
  children: React.ReactNode;
}) {
  const n = sections.findIndex((s) => s.key === k);
  return (
    <div className={`group relative flex min-w-0 flex-col rounded-xl border border-line bg-panel p-6 transition hover:border-racing ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono text-xs font-bold text-racing">{String(n + 1).padStart(2, "0")}</span>
        {note && <span className="font-mono text-[11px] tracking-widest text-muted uppercase">{note}</span>}
      </div>
      <h3 className="font-display mt-2 text-2xl font-black">{sections[n].label}</h3>
      <div className="mt-4 flex-1">{children}</div>
      {/* The whole tile opens the page; links inside it sit above this one. */}
      <Link
        href={href}
        className="mt-5 font-mono text-xs font-bold tracking-[0.12em] text-racing uppercase after:absolute after:inset-0 after:rounded-xl group-hover:underline"
      >
        {open} →
      </Link>
    </div>
  );
}

function Rows({ rows, strong = "value" }: { rows: { label: string; value: string }[]; strong?: "label" | "value" }) {
  return (
    <dl>
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-3 border-t border-line py-2 text-sm first:border-t-0">
          <dt className={`min-w-0 truncate ${strong === "label" ? "font-semibold" : "text-muted"}`}>{r.label}</dt>
          <dd className={`truncate text-right ${strong === "value" ? "font-semibold" : "text-muted"}`}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="relative z-10 rounded-lg border border-dashed border-line p-4 text-sm text-muted">{children}</p>;
}

/** Bottom of each home: the other tab. */
export function OtherTabStrip({ other }: { other: HubPage["other"] }) {
  const inner = (
    <>
      <span className="flex items-center gap-4">
        {other.tab === "elite" ? (
          <img src={other.avatar} alt="" className="h-12 w-12 rounded-full bg-white object-cover" />
        ) : (
          <ApexG size={48} />
        )}
        <span>
          <span className="kicker">Also racing with us</span>
          <span className="font-display mt-1 block text-xl font-black">{other.name}</span>
        </span>
      </span>
      <span className="font-mono text-xs font-bold tracking-[0.12em] text-racing uppercase group-hover:underline">
        Visit their tab →
      </span>
    </>
  );
  const cls = "group flex flex-wrap items-center justify-between gap-6 px-4 md:px-8 xl:px-12 py-10";
  return (
    <section className="mt-12 border-y border-line bg-panel">
      {other.external ? (
        <a href={other.href} target="_blank" rel="noopener noreferrer" className={cls}>
          {inner}
        </a>
      ) : (
        <Link href={other.href} className={cls}>
          {inner}
        </Link>
      )}
    </section>
  );
}
