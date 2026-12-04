import Link from "next/link";
import type { RaceEvent, RaceMode, RacesPage, Start } from "@tg/contracts";
import { ContentDownloads } from "@/components/ContentDownloads";
import { EventCard } from "@/components/EventCard";
import { SectionPage } from "@/components/SectionPage";
import { startTime, zoneName } from "@/format";

const empty = "rounded-xl border border-dashed border-line p-8 text-muted";

/** Races on either tab: our schedule, modes and calendar, or a friend's saved setups. */
export function Races({ page }: { page: RacesPage }) {
  const { brand, tab, modes } = page;
  const ask = tab === "gondal" ? "/discord" : brand.discordUrl;
  return (
    <SectionPage
      brand={brand}
      section="races"
      title="Sched"
      accent="ule"
      lede={
        tab === "gondal"
          ? "The server switches race modes by itself on schedule. Race nights get called on Discord. Install the cars and tracks for a mode before you join, or Content Manager will say content is missing."
          : "The race setups saved on their server. They pick which one runs and change them often. Open one to see what to install."
      }
    >
      {modes === null ? (
        <p className={empty}>The race list can&apos;t be read right now. Check back soon.</p>
      ) : modes.length === 0 ? (
        <p className={empty}>No saved races yet.</p>
      ) : tab === "gondal" ? (
        <>
          <ComingUp ahead={page.ahead} zone={page.zone} />
          <section className="mt-12">
            <h2 className="font-display text-2xl font-extrabold">Race modes and what you need</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {modes.map((m) => (
                <ModeCard key={m.id} mode={m} ask={ask} open />
              ))}
            </div>
            <p className="mt-6 text-sm text-muted">
              Got a mod as a zip? Drag it onto Content Manager to install it. Then{" "}
              <a href={brand.joinUrl} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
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
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {modes.map((m) => (
            <ModeCard key={m.id} mode={m} ask={ask} />
          ))}
        </div>
      )}

      {tab === "gondal" ? (
        <EventsCalendar events={page.events} zone={page.zone} />
      ) : (
        <p className="mt-8 text-sm text-muted">
          Missing a mod? Ask on{" "}
          <a href={brand.discordUrl} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
            their Discord
          </a>
          . Got it as a zip? Drag it onto Content Manager to install, then join.
        </p>
      )}
    </SectionPage>
  );
}

function ComingUp({ ahead, zone }: { ahead: Start[]; zone: string }) {
  const when = (at: string) => `${startTime(at, zone, true)} (${zoneName(zone)} time)`;
  if (ahead.length === 0) {
    return (
      <section>
        <h2 className="font-display text-2xl font-extrabold">Coming up</h2>
        <p className="mt-2 text-muted">Nothing fixed this week. Watch Discord for race nights.</p>
      </section>
    );
  }
  return (
    <section>
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 [&::-webkit-details-marker]:hidden">
          <h2 className="font-display text-2xl font-extrabold">
            Coming up <span className="inline-block text-racing transition-transform group-open:rotate-90">›</span>
          </h2>
          <span className="text-sm text-muted">
            Next: {ahead[0].name}, {when(ahead[0].at)}
          </span>
        </summary>
        <ol className="mt-4 divide-y divide-line rounded-xl border border-line bg-panel">
          {ahead.map((s) => (
            <li key={`${s.raceId}-${s.at}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3">
              <span className="font-semibold">{s.name}</span>
              <time dateTime={s.at} className="text-sm text-muted">
                {when(s.at)}
              </time>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

function ModeCard({ mode, ask, open = false }: { mode: RaceMode; ask: string; open?: boolean }) {
  const cars = mode.content.filter((c) => c.type === "Car").length;
  return (
    <article className={`rounded-xl border bg-panel p-5 ${mode.running ? "border-racing" : "border-line"}`}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display min-w-0 text-xl leading-tight font-extrabold">{mode.name}</h3>
        {mode.running && <span className="shrink-0 rounded-full bg-racing px-3 py-1 text-xs font-bold text-ink uppercase">On now</span>}
      </div>
      <p className="mt-1 text-sm text-muted">
        {[mode.trackName !== mode.name && mode.trackName, mode.sessions.join(" · "), mode.slots && `${mode.slots} slots`].filter(Boolean).join(" · ")}
      </p>
      {mode.cars && <p className="mt-3 text-sm">{mode.cars}</p>}
      {open ? (
        <div className="mt-3">
          <ContentDownloads items={mode.content} askUrl={ask} />
        </div>
      ) : (
        <details className="group mt-4" open={mode.running}>
          <summary className="cursor-pointer list-none text-sm font-semibold text-racing [&::-webkit-details-marker]:hidden">
            <span className="inline-block transition-transform group-open:rotate-90">›</span> What you need: {cars} {cars === 1 ? "car" : "cars"} and the
            track
          </summary>
          <div className="mt-3">
            <ContentDownloads items={mode.content} askUrl={ask} />
          </div>
        </details>
      )}
    </article>
  );
}

/** Race nights and league rounds from the events calendar. */
function EventsCalendar({ events, zone }: { events: RaceEvent[] | null; zone: string }) {
  const now = Date.now();
  const upcoming = events?.filter((e) => Date.parse(e.startsAt) >= now) ?? [];
  const past = events?.filter((e) => Date.parse(e.startsAt) < now).reverse().slice(0, 6) ?? [];
  return (
    <section id="events" className="mt-14 scroll-mt-32">
      <h2 className="font-display text-2xl font-extrabold">Event calendar</h2>
      <p className="mt-1 text-sm text-muted">Race nights and league rounds. Times shown in {zoneName(zone)} time.</p>
      {events === null ? (
        <p className="mt-4 rounded-xl border border-dashed border-line p-6 text-muted">The calendar is offline right now.</p>
      ) : upcoming.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line p-6 text-muted">Nothing on the calendar yet. Race nights are called on Discord first.</p>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {upcoming.map((e) => (
            <EventCard key={e.id} event={e} zone={zone} />
          ))}
        </div>
      )}
      {past.length > 0 && (
        <>
          <h3 className="font-display mt-10 text-lg font-extrabold">Past events</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {past.map((e) => (
              <EventCard key={e.id} event={e} zone={zone} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
