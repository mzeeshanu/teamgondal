import type { Metadata } from "next";
import { ConfirmButton } from "@/components/ConfirmButton";
import { listRaces, panelConfigured, scheduledNow, scheduleZone, WEEK, weekAhead, type PanelRace } from "@/lib/acPanel";
import { getAcServerStatus } from "@/lib/acServer";
import { isRaceControlAdmin, raceControlConfigured } from "@/lib/raceControlAuth";
import { backToSchedule, saveSchedule, signIn, signOut, startNow, unschedule } from "./actions";

export const metadata: Metadata = { title: "Race control", robots: { index: false } };
export const dynamic = "force-dynamic";

const DAY_LABEL: Record<string, string> = { MO: "Mon", TU: "Tue", WE: "Wed", TH: "Thu", FR: "Fri", SA: "Sat", SU: "Sun" };

export default async function RaceControlPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { ok, error } = await searchParams;
  const admin = await isRaceControlAdmin();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-racing">Assetto Corsa server</p>
          <h1 className="font-display text-4xl font-black italic">
            Race <span className="text-racing">control</span>
          </h1>
        </div>
        {admin && (
          <form action={signOut}>
            <button className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-muted hover:text-white">Sign out</button>
          </form>
        )}
      </div>

      {ok && <p className="mb-6 rounded-lg border border-green-600/50 bg-green-950/40 p-4 text-green-300">{ok}</p>}
      {error && <p className="mb-6 rounded-lg border border-red-600/50 bg-red-950/40 p-4 text-red-300">{error}</p>}

      {!admin ? <SignIn /> : <Control />}
    </div>
  );
}

function SignIn() {
  if (!raceControlConfigured()) {
    return <p className="text-muted">Race control is not set up yet: RACE_CONTROL_KEY is missing on the server.</p>;
  }
  return (
    <form action={signIn} className="max-w-sm rounded-2xl border border-line bg-panel p-6">
      <label className="block text-sm font-semibold" htmlFor="key">
        Race control key
      </label>
      <input
        id="key"
        name="key"
        type="password"
        required
        autoComplete="current-password"
        className="mt-2 w-full rounded-md border border-line bg-ink px-3 py-2"
      />
      <button className="mt-4 w-full rounded-md bg-racing px-4 py-2 font-bold text-ink hover:bg-yellow-300">Sign in</button>
    </form>
  );
}

async function Control() {
  if (!panelConfigured()) {
    return <p className="text-muted">The website has no panel login yet: set AC_PANEL_USER and AC_PANEL_PASSWORD.</p>;
  }
  let races: PanelRace[];
  try {
    races = await listRaces();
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
