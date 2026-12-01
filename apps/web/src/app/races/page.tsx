import type { Metadata } from "next";
import Link from "next/link";
import { contentSource } from "@/lib/acContent";
import { scheduleZone, weekAhead } from "@/lib/acPanel";
import { acServer } from "@/lib/acServer";
import { publicRaces } from "@/lib/races";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Races",
  description:
    "What runs on the Team Gondal Assetto Corsa server this week, and the cars and tracks you need for each race.",
};
export const revalidate = 120;

export default async function RacesPage() {
  const races = await publicRaces();
  const ahead = races ? weekAhead(races) : [];
  const zone = scheduleZone.split("/").pop()?.replace("_", " ");

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-racing">
        Assetto Corsa server
      </p>
      <h1 className="font-display text-4xl font-black italic">
        This week on <span className="text-racing">the server</span>
      </h1>
      <p className="mt-2 max-w-2xl text-muted">
        The server switches race modes by itself on schedule. Race nights get
        called on Discord. Install the cars and tracks for a mode before you
        join, or Content Manager will say content is missing.
      </p>

      {races === null ? (
        <p className="mt-8 rounded-xl border border-dashed border-line p-8 text-muted">
          The schedule is offline right now. Check back soon.
        </p>
      ) : (
        <>
          <section className="mt-10">
            {ahead.length === 0 ? (
              <>
                <h2 className="font-display text-2xl font-extrabold">
                  Coming up
                </h2>
                <p className="mt-2 text-muted">
                  Nothing fixed this week. Watch Discord for race nights.
                </p>
              </>
            ) : (
              <details className="group">
                <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 [&::-webkit-details-marker]:hidden">
                  <h2 className="font-display text-2xl font-extrabold">
                    Coming up{" "}
                    <span className="inline-block text-racing transition-transform group-open:rotate-90">
                      ›
                    </span>
                  </h2>
                  <span className="text-sm text-muted">
                    Next: {ahead[0].race.name},{" "}
                    {ahead[0].at.toLocaleString("en-US", {
                      timeZone: scheduleZone,
                      weekday: "long",
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    ({zone} time)
                  </span>
                </summary>
                <ol className="mt-4 divide-y divide-line rounded-2xl border border-line bg-panel">
                  {ahead.map(({ race, at }) => (
                    <li
                      key={`${race.id}-${at.toISOString()}`}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3"
                    >
                      <span className="font-semibold">{race.name}</span>
                      <time
                        dateTime={at.toISOString()}
                        className="text-sm text-muted"
                      >
                        {at.toLocaleString("en-US", {
                          timeZone: scheduleZone,
                          weekday: "long",
                          hour: "numeric",
                          minute: "2-digit",
                        })}{" "}
                        ({zone} time)
                      </time>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </section>

          <section className="mt-12">
            <h2 className="font-display text-2xl font-extrabold">
              Race modes and what you need
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {races.map((race) => {
                const content = [
                  ...(race.detail?.cars ?? []).map((c) => ({
                    ...c,
                    type: "Car",
                  })),
                  { id: race.track, name: race.trackName, type: "Track" },
                ];
                const mods = content.filter(
                  (c) => contentSource(c.id).kind === "mod",
                );
                return (
                  <article
                    key={race.id}
                    className={`rounded-2xl border bg-panel p-5 ${race.running ? "border-racing" : "border-line"}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-xl font-extrabold italic leading-tight">
                        {race.name}
                      </h3>
                      {race.running && (
                        <span className="shrink-0 rounded-full bg-racing px-3 py-1 text-xs font-bold uppercase text-ink">
                          On now
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted">
                      {race.trackName} · {race.sessions.join(" · ")}
                    </p>
                    <p className="mt-3 text-sm">{race.cars}</p>
                    {mods.length === 0 ? (
                      <p className="mt-3 text-sm text-green-400">
                        All Kunos content: comes with Assetto Corsa and its DLC
                        packs.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-1.5 text-sm">
                        {mods.map((m) => {
                          const src = contentSource(m.id);
                          const url = src.kind === "mod" ? src.url : undefined;
                          return (
                            <li
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2"
                            >
                              <span>
                                <span className="text-xs uppercase tracking-widest text-muted">
                                  {m.type} mod
                                </span>{" "}
                                <span className="font-semibold">{m.name}</span>
                                {src.kind === "mod" && src.by && (
                                  <span className="text-muted">
                                    {" "}
                                    by {src.by}
                                  </span>
                                )}
                              </span>
                              {url ? (
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded-md bg-racing px-3 py-1 text-xs font-bold text-ink hover:bg-yellow-300"
                                >
                                  Download
                                </a>
                              ) : (
                                <a
                                  href={site.discordInvite}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-semibold text-racing hover:underline"
                                >
                                  Ask in Discord
                                </a>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </article>
                );
              })}
            </div>
            <p className="mt-6 text-sm text-muted">
              Got a mod as a zip? Drag it onto Content Manager to install it.
              Then{" "}
              <a
                href={acServer.joinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-racing hover:underline"
              >
                join the server
              </a>{" "}
              or watch the{" "}
              <Link href="/live" className="text-racing hover:underline">
                live timing
              </Link>
              .
            </p>
          </section>
        </>
      )}
    </div>
  );
}
