import type { Metadata } from "next";
import { ConfirmButton } from "@/components/ConfirmButton";
import { catalog as getCatalog, listRaces, panelConfigured, scheduledNow, scheduleZone, WEEK, weekAhead, type PanelRace } from "@/lib/acPanel";
import { getAcServerStatus } from "@/lib/acServer";
import { backToSchedule, saveSchedule, setUpRace, startNow, unschedule } from "./actions";

export const metadata: Metadata = { title: "Race control", robots: { index: false } };
export const dynamic = "force-dynamic";

const DAY_LABEL: Record<string, string> = { MO: "Mon", TU: "Tue", WE: "Wed", TH: "Thu", FR: "Fri", SA: "Sat", SU: "Sun" };

export default async function RaceControlPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; from?: string }> }) {
  const { ok, error, from } = await searchParams;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-racing">Assetto Corsa server</p>
        <h1 className="font-display text-4xl font-black italic">
          Race <span className="text-racing">control</span>
        </h1>
      </div>

      {ok && <p className="mb-6 rounded-lg border border-green-600/50 bg-green-950/40 p-4 text-green-300">{ok}</p>}
      {error && <p className="mb-6 rounded-lg border border-red-600/50 bg-red-950/40 p-4 text-red-300">{error}</p>}

      <Control from={from && /^[0-9a-f-]{36}$/.test(from) ? from : undefined} />
    </div>
  );
}

async function Control({ from }: { from?: string }) {
  if (!panelConfigured()) {
    return <p className="text-muted">The website has no panel login yet: set AC_PANEL_USER and AC_PANEL_PASSWORD.</p>;
  }
  let races: PanelRace[];
  let setup: Awaited<ReturnType<typeof getCatalog>>;
  try {
    [races, setup] = await Promise.all([listRaces(), getCatalog(from)]);
  } catch (err) {
    return <p className="text-red-300">Could not reach the server panel: {err instanceof Error ? err.message : "unknown error"}</p>;
  }
  const status = await getAcServerStatus();
  const running = races.find((r) => r.running);
  const planned = scheduledNow(races);
  const offSchedule = planned && running?.id !== planned.race.id;
  const ahead = weekAhead(races);
  const restartWarning = (name: string) =>
    `Start ${name} now? The server restarts${status?.players ? ` and ${status.players} connected driver${status.players === 1 ? " is" : "s are"} disconnected` : ""}.`;

  return (
    <div className="space-y-10">
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-panel p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-muted">On the server now</p>
          <p className="font-display mt-1 text-2xl font-extrabold italic">{running?.name ?? (status ? status.track : "Offline")}</p>
          {status && (
            <p className="mt-1 text-sm text-muted">
              {status.players} / {status.maxPlayers} drivers · {status.session}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-line bg-panel p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-muted">The schedule says</p>
          <p className="font-display mt-1 text-2xl font-extrabold italic">{planned?.race.name ?? "Nothing scheduled"}</p>
          {offSchedule ? (
            <form action={backToSchedule} className="mt-3">
              <ConfirmButton
                confirm={restartWarning(planned.race.name)}
                pending="Switching…"
                className="rounded-md bg-racing px-4 py-2 text-sm font-bold text-ink hover:bg-yellow-300 disabled:opacity-60"
              >
                Back to schedule
              </ConfirmButton>
            </form>
          ) : (
            planned && <p className="mt-1 text-sm text-green-400">Running as planned.</p>
          )}
        </div>
      </section>

      <RaceSetupForm setup={setup} fromName={races.find((r) => r.id === from)?.name} warning={restartWarning("this race")} />

      <section>
        <h2 className="font-display text-2xl font-extrabold">Race modes</h2>
        <p className="mt-1 text-sm text-muted">
          Start any mode now to override the schedule. It stays on until the next scheduled start. Times are {scheduleZone.replace("_", " ")}.
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {races.map((race) => (
            <article key={race.id} className={`rounded-2xl border bg-panel p-5 ${race.running ? "border-racing" : "border-line"}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-extrabold italic leading-tight">{race.name}</h3>
                  <p className="mt-1 text-sm text-muted">{race.trackName}</p>
                </div>
                {race.running ? (
                  <span className="shrink-0 rounded-full bg-racing px-3 py-1 text-xs font-bold uppercase text-ink">On now</span>
                ) : (
                  <form action={startNow} className="shrink-0">
                    <input type="hidden" name="id" value={race.id} />
                    <input type="hidden" name="name" value={race.name} />
                    <ConfirmButton
                      confirm={restartWarning(race.name)}
                      pending="Starting…"
                      className="rounded-md bg-racing px-4 py-2 text-sm font-bold text-ink hover:bg-yellow-300 disabled:opacity-60"
                    >
                      Start now
                    </ConfirmButton>
                  </form>
                )}
              </div>
              <p className="mt-3 text-sm">{race.cars}</p>
              <a href={`/race-control?from=${race.id}#setup`} className="mt-1 inline-block text-xs text-racing underline hover:text-yellow-300">
                Use as a starting point
              </a>
              <p className="mt-1 text-xs text-muted">
                {race.sessions.join(" · ")}
                {race.slots && ` · ${race.slots}`}
                {race.timeOfDay && ` · ${race.timeOfDay}`}
              </p>

              <form action={saveSchedule} className="mt-4 border-t border-line pt-4">
                <input type="hidden" name="id" value={race.id} />
                <input type="hidden" name="name" value={race.name} />
                <p className="text-xs font-bold uppercase tracking-widest text-muted">
                  Weekly schedule
                  {race.otherSchedule && <span className="ml-2 normal-case text-yellow-300">(set in the panel, saving here replaces it)</span>}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {WEEK.map((d) => (
                    <label key={d} className="cursor-pointer">
                      <input type="checkbox" name="days" value={d} defaultChecked={race.schedule?.days.includes(d)} className="peer sr-only" />
                      <span className="block rounded-md border border-line px-2.5 py-1.5 text-xs font-bold text-muted peer-checked:border-racing peer-checked:bg-racing peer-checked:text-ink peer-focus-visible:ring-2 peer-focus-visible:ring-white">
                        {DAY_LABEL[d]}
                      </span>
                    </label>
                  ))}
                  <input
                    type="time"
                    name="time"
                    required
                    defaultValue={race.schedule?.time ?? "20:00"}
                    aria-label={`Start time for ${race.name}`}
                    className="ml-1 rounded-md border border-line bg-ink px-2 py-1 text-sm [color-scheme:dark]"
                  />
                  <ConfirmButton pending="Saving…" className="rounded-md border border-line px-3 py-1.5 text-xs font-bold hover:border-white disabled:opacity-60">
                    Save
                  </ConfirmButton>
                </div>
              </form>
              {(race.schedule || race.otherSchedule) && (
                <form action={unschedule} className="mt-2">
                  <input type="hidden" name="id" value={race.id} />
                  <input type="hidden" name="name" value={race.name} />
                  <ConfirmButton pending="Removing…" className="text-xs text-muted underline hover:text-white">
                    Take off the schedule
                  </ConfirmButton>
                </form>
              )}
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold">Next 7 days</h2>
        {ahead.length === 0 ? (
          <p className="mt-2 text-muted">Nothing scheduled. Pick days on a mode above.</p>
        ) : (
          <ol className="mt-4 divide-y divide-line rounded-2xl border border-line bg-panel">
            {ahead.map(({ race, at }) => (
              <li key={`${race.id}-${at.toISOString()}`} className="flex items-center justify-between gap-4 px-5 py-3">
                <span className="font-semibold">{race.name}</span>
                <time dateTime={at.toISOString()} className="text-sm text-muted">
                  {at.toLocaleString("en-US", { timeZone: scheduleZone, weekday: "short", hour: "numeric", minute: "2-digit" })}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function RaceSetupForm({
  setup: { catalog, setup },
  fromName,
  warning,
}: {
  setup: Awaited<ReturnType<typeof getCatalog>>;
  fromName?: string;
  warning: string;
}) {
  const field = "mt-1 w-full rounded-md border border-line bg-ink px-3 py-2 text-sm [color-scheme:dark]";
  const label = "block text-xs font-bold uppercase tracking-widest text-muted";
  const picked = `${setup.track}|${setup.layout}`;
  return (
    <section id="setup" className="scroll-mt-24 rounded-2xl border border-line bg-panel p-6">
      <h2 className="font-display text-2xl font-extrabold">Set up a race</h2>
      <p className="mt-1 text-sm text-muted">
        {fromName ? `Starting from ${fromName}. ` : ""}
        Pick a track and any cars on the server, then start it now or save it as a mode. Saving with a mode&apos;s name
        changes that mode.
      </p>
      <form action={setUpRace} className="mt-5 space-y-5">
        <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
          <div>
            <label className={label} htmlFor="setup-name">
              Name
            </label>
            <input id="setup-name" name="name" required maxLength={60} defaultValue="Quick Race" className={field} />
          </div>
          <div>
            <label className={label} htmlFor="setup-track">
              Track
            </label>
            <select id="setup-track" name="track" defaultValue={picked} className={field}>
              {catalog.tracks.map((t) => (
                <option key={`${t.track}|${t.layout}`} value={`${t.track}|${t.layout}`}>
                  {t.name} ({Math.min(t.slots, catalog.maxClients)} grid slots)
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className={label}>Cars</legend>
          <p className="mt-1 text-xs text-muted">The grid fills every slot, taking the cars in turn.</p>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.cars.map((c) => (
              <label key={c.id} className="cursor-pointer">
                <input type="checkbox" name="cars" value={c.id} defaultChecked={setup.cars.includes(c.id)} className="peer sr-only" />
                <span className="block truncate rounded-md border border-line px-3 py-1.5 text-sm text-muted peer-checked:border-racing peer-checked:bg-racing/15 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-white">
                  {c.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div>
            <label className={label} htmlFor="setup-practice">
              Practice (min)
            </label>
            <input id="setup-practice" name="practice" type="number" min={0} max={1440} defaultValue={setup.practice} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="setup-qualify">
              Qualifying (min)
            </label>
            <input id="setup-qualify" name="qualify" type="number" min={0} max={120} defaultValue={setup.qualify} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="setup-race">
              Race
            </label>
            <div className="flex gap-2">
              <input id="setup-race" name="race" type="number" min={0} max={180} defaultValue={setup.race} className={field} />
              <select name="raceIn" defaultValue={setup.raceIn} aria-label="Race length in" className={field}>
                <option value="Laps">laps</option>
                <option value="Time">min</option>
              </select>
            </div>
          </div>
          <div>
            <label className={label} htmlFor="setup-time">
              Time of day
            </label>
            <input id="setup-time" name="timeOfDay" type="time" defaultValue={setup.timeOfDay} className={field} />
          </div>
        </div>
        <p className="text-xs text-muted">Set a session to 0 to skip it. 1440 minutes of practice keeps the server open all day.</p>

        <div className="flex flex-wrap gap-3">
          <ConfirmButton
            name="intent"
            value="start"
            confirm={warning}
            pending="Working…"
            className="rounded-md bg-racing px-5 py-2 text-sm font-bold text-ink hover:bg-yellow-300 disabled:opacity-60"
          >
            Start now
          </ConfirmButton>
          <ConfirmButton
            name="intent"
            value="save"
            pending="Working…"
            className="rounded-md border border-line px-5 py-2 text-sm font-bold hover:border-white disabled:opacity-60"
          >
            Save as a mode
          </ConfirmButton>
        </div>
      </form>
    </section>
  );
}
