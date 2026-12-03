import { ContentDownloads } from "./ContentDownloads";
import { elite } from "@/lib/elite";
import type { EliteLive } from "@/lib/elitePanel";

const left = (m: number | null) => (m === null ? "—" : m > 120 ? `${Math.round(m / 60)} h` : `${m} min`);

/** What's on Elite's server now: the session, who's driving, and what to install for it. */
export function EliteOnNow({ live }: { live: EliteLive | null }) {
  if (!live) {
    return (
      <div className="rounded-xl border border-dashed border-line p-6">
        <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-widest text-muted uppercase">
          <span className="h-2.5 w-2.5 rounded-full bg-muted" aria-hidden="true" /> Offline
        </p>
        <p className="mt-3 text-muted">
          Their server is off.{" "}
          <a href={elite.discordInvite} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
            Check their Discord
          </a>{" "}
          for when it&apos;s back.
        </p>
      </div>
    );
  }
  const { status } = live;
  return (
    <section className="grid gap-8 rounded-xl border border-line bg-panel p-6 md:grid-cols-[1fr_1.2fr] md:p-7">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-widest text-green-400 uppercase">
          <span className="h-2.5 w-2.5 rounded-full bg-green-500 shadow-[0_0_10px] shadow-green-500" aria-hidden="true" />
          {status.drivers.length > 0 ? "Live" : "Online"} · {status.session}
        </p>
        <h2 className="font-display mt-3 text-2xl leading-tight font-extrabold [font-stretch:110%]">{live.trackName}</h2>
        <dl className="mt-6 grid grid-cols-3 gap-x-6 gap-y-4">
          {[
            { label: "Drivers", value: `${status.players} / ${status.maxPlayers}` },
            { label: "Cars", value: String(status.cars.length) },
            { label: "Left", value: left(status.minutesLeft) },
          ].map((s) => (
            <div key={s.label}>
              <dt className="font-mono text-[11px] tracking-widest text-muted uppercase">{s.label}</dt>
              <dd className="mt-0.5 font-bold">{s.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6">
          <p className="font-mono text-[11px] tracking-widest text-muted uppercase">On track</p>
          {status.drivers.length === 0 ? (
            <p className="mt-1 text-sm text-muted">Nobody right now.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
              {status.drivers.map((d) => (
                <li key={d.name} className="flex flex-wrap items-baseline justify-between gap-x-3 px-3 py-2 text-sm">
                  <span className="font-semibold">{d.name}</span>
                  <span className="truncate text-xs text-muted">{live.carName(d.car)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {status.passwordProtected && (
          <p className="mt-6 text-sm text-muted">
            Joining needs a password: ask on{" "}
            <a href={elite.discordInvite} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
              their Discord
            </a>
            .
          </p>
        )}
      </div>
      <div className="min-w-0">
        <p className="mb-3 font-mono text-[11px] tracking-widest text-muted uppercase">What you need for it</p>
        <ContentDownloads items={live.content} links={status.links} askUrl={elite.discordInvite} />
      </div>
    </section>
  );
}
