import type { Metadata } from "next";
import { ContentDownloads } from "@/components/ContentDownloads";
import { PageHeading } from "@/components/Headings";
import { elite } from "@/lib/elite";
import { eliteRaces, eliteStatus, humanizeFolder } from "@/lib/elitePanel";

export const metadata: Metadata = {
  title: "Races · Elite Automotive Club",
  description: "The race setups saved on Elite Automotive Club's Assetto Corsa server, and the cars and tracks to install for each.",
};
export const revalidate = 60;

export default async function EliteRacesPage() {
  const [races, status] = await Promise.all([eliteRaces(), eliteStatus()]);
  const links = status?.links ?? {};
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageHeading
        kicker={elite.name}
        title="Race"
        accent="setups"
        lede="The races saved on their server. They pick which one runs and change them often. Open one to see what to install."
      />
      {races === null ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">Their race list can&apos;t be read right now.</p>
      ) : races.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">No saved races yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {races.map((race) => (
            <article key={race.id} className={`rounded-xl border bg-panel p-5 ${race.running ? "border-racing" : "border-line"}`}>
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display min-w-0 text-lg leading-tight font-extrabold [font-stretch:110%]">
                  {race.trackName || race.name}
                </h2>
                {race.running && (
                  <span className="shrink-0 rounded-full bg-racing px-3 py-1 text-xs font-bold text-ink uppercase">On now</span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">
                {[race.sessions.join(" · "), race.slots && `${race.slots} slots`].filter(Boolean).join(" · ")}
              </p>
              <details className="group mt-4" open={race.running}>
                <summary className="cursor-pointer list-none text-sm font-semibold text-racing [&::-webkit-details-marker]:hidden">
                  <span className="inline-block transition-transform group-open:rotate-90">›</span> What you need:{" "}
                  {race.carList.length} {race.carList.length === 1 ? "car" : "cars"} and the track
                </summary>
                <div className="mt-3">
                  <ContentDownloads
                    items={[
                      ...race.carList.map((c) => ({ ...c, type: "Car" as const })),
                      { id: race.track, name: race.trackName || humanizeFolder(race.track), type: "Track" as const },
                    ]}
                    links={links}
                    askUrl={elite.discordInvite}
                  />
                </div>
              </details>
            </article>
          ))}
        </div>
      )}
      <p className="mt-8 text-sm text-muted">
        Missing a mod? Ask on{" "}
        <a href={elite.discordInvite} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
          their Discord
        </a>
        . Got it as a zip? Drag it onto Content Manager to install, then join.
      </p>
    </div>
  );
}
