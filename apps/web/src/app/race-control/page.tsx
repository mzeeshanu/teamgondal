import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/ConfirmButton";
import { PageHeading } from "@/components/Headings";
import { days, type ClipAdminPage, type RaceControlPage as Model } from "@tg/contracts";
import { bff } from "@/data/bff";
import { startTime, zoneName } from "@/format";
import { backToSchedule, saveClips, saveSchedule, setUpRace, startNow, unschedule } from "./actions";

export const metadata: Metadata = { title: "Race control", robots: { index: false } };
export const dynamic = "force-dynamic";

const DAY_LABEL: Record<string, string> = { MO: "Mon", TU: "Tue", WE: "Wed", TH: "Thu", FR: "Fri", SA: "Sat", SU: "Sun" };

const TABS = [
  { id: "now", label: "Now" },
  { id: "modes", label: "Race modes" },
  { id: "setup", label: "Set up a race" },
  { id: "clips", label: "Background clips" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default async function RaceControlPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; from?: string; tab?: string }>;
}) {
  const { ok, error, from: rawFrom, tab: rawTab } = await searchParams;
  const from = rawFrom && /^[0-9a-f-]{36}$/.test(rawFrom) ? rawFrom : undefined;
  const tab: TabId = TABS.find((t) => t.id === rawTab)?.id ?? (from ? "setup" : "now");

  return (
    <div className="px-4 md:px-8 xl:px-12 py-12">
      {/* Everyone can open it until sign-in exists; then only admins will see it. */}
      <PageHeading kicker="Admin · shown to everyone for now" title="Race" accent="control" />

      <nav aria-label="Race control" className="mb-8 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/race-control?tab=${t.id}`}
            aria-current={t.id === tab ? "page" : undefined}
            className={`-mb-px inline-flex h-12 shrink-0 items-center border-b-[3px] px-4 text-sm font-extrabold tracking-wider uppercase transition ${
              t.id === tab ? "border-racing text-cream" : "border-transparent text-muted hover:text-cream"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {ok && (
        <p role="status" className="mb-6 rounded-lg border border-green-600/50 bg-green-950/40 p-4 text-green-300">
          {ok}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-6 rounded-lg border border-red-600/50 bg-red-950/40 p-4 text-red-300">
          {error}
        </p>
      )}

      {tab === "clips" ? <Clips /> : <Control from={from} tab={tab} />}
    </div>
  );
}

/** Which clips play behind each tab. Untick one to keep it off the background; the files stay. */
async function Clips() {
  let model: ClipAdminPage;
  try {
    model = await bff.clips();
  } catch {
    return <p className="text-red-300">Could not reach the BFF. Try again in a moment.</p>;
  }
  return (
    <form action={saveClips} className="space-y-10">
      <Back tab="clips" />
      <p className="max-w-2xl text-muted">
        Ticked clips play behind that tab. Untick one to take it off the background; you can switch it back on any time.
      </p>
      {!model.canSave && (
        <p role="alert" className="rounded-lg border border-amber-600/50 bg-amber-950/40 p-4 text-amber-200">
          The BFF has no ADMIN_API_KEY yet, so changes here can&apos;t be saved.
        </p>
      )}
      {model.tabs.map((t) => {
        const on = t.clips.filter((c) => !c.hidden).length;
        return (
          <section key={t.tab}>
            <h2 className="font-display text-2xl font-extrabold">
              {t.name} <span className="font-mono text-sm font-bold text-muted">{on} / {t.clips.length} on</span>
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {t.clips.map((c) => (
                <li key={c.name}>
                  <input type="hidden" name="clip" value={c.name} />
                  <label className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-line bg-panel transition has-checked:border-racing/70">
                    <span className="relative block aspect-video bg-ink">
                      {/* eslint-disable-next-line @next/next/no-img-element -- small static posters, no resizing needed */}
                      <img
                        src={`/clips/${c.name}.jpg`}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover opacity-40 grayscale transition group-has-checked:opacity-100 group-has-checked:grayscale-0"
                      />
                    </span>
                    <span className="flex items-center gap-3 p-3">
                      <input type="checkbox" name="on" value={c.name} defaultChecked={!c.hidden} className="h-5 w-5 shrink-0 accent-racing" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{c.title}</span>
                        <span className="block truncate text-sm text-muted">
                          {c.credit} · {c.name}
                        </span>
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <div className="sticky bottom-4 flex justify-end">
        <ConfirmButton
          pending="Saving…"
          disabled={!model.canSave}
          className="rounded-md bg-racing px-5 py-2.5 font-bold text-ink shadow-lg hover:brightness-110 disabled:opacity-60"
        >
          Save clips
        </ConfirmButton>
      </div>
    </form>
  );
}

/** Tells an action which tab to come back to. */
const Back = ({ tab }: { tab: TabId }) => <input type="hidden" name="tab" value={tab} />;

type Ready = Extract<Model, { state: "ready" }>;

async function Control({ from, tab }: { from?: string; tab: TabId }) {
  let model: Model | null;
  try {
    model = await bff.raceControl(from);
  } catch {
    return <p className="text-red-300">Could not reach the BFF. Try again in a moment.</p>;
  }
  if (!model || model.state === "unconfigured") {
    return <p className="text-muted">The BFF has no panel login yet: set AC_PANEL_USER and AC_PANEL_PASSWORD on it.</p>;
  }
  if (model.state === "unreachable") {
    return <p className="text-red-300">Could not reach the server panel: {model.error}</p>;
  }
  const { races, status, planned, ahead, zone } = model;
  const running = races.find((r) => r.running);
  const offSchedule = planned && running?.id !== planned.raceId;
  const restartWarning = (name: string) =>
    `Start ${name} now? The server restarts${status?.players ? ` and ${status.players} connected driver${status.players === 1 ? " is" : "s are"} disconnected` : ""}.`;

  return (
    <div className="space-y-10">
      {tab === "now" && (
        <>
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-panel p-6">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">On the server now</p>
          <p className="font-display mt-1 text-2xl font-extrabold">{running?.name ?? (status ? status.track : "Offline")}</p>
          {status && (
            <p className="mt-1 text-sm text-muted">
              {status.players} / {status.maxPlayers} drivers · {status.session}
            </p>
          )}
        </div>
        <div className="rounded-xl border border-line bg-panel p-6">
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">The schedule says</p>
          <p className="font-display mt-1 text-2xl font-extrabold">{planned?.name ?? "Nothing scheduled"}</p>
          {offSchedule ? (
            <form action={backToSchedule} className="mt-3">
              <Back tab="now" />
              <ConfirmButton
                confirm={restartWarning(planned.name)}
                pending="Switching…"
                className="rounded-md bg-racing px-4 py-2 text-sm font-bold text-ink hover:brightness-110 disabled:opacity-60"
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
        <h2 className="font-display text-2xl font-extrabold">Next 7 days</h2>
        {ahead.length === 0 ? (
          <p className="mt-2 text-muted">Nothing scheduled. Pick days under Race modes.</p>
        ) : (
          <ol className="mt-4 divide-y divide-line rounded-xl border border-line bg-panel">
            {ahead.map((s) => (
              <li key={`${s.raceId}-${s.at}`} className="flex items-center justify-between gap-4 px-5 py-3">
                <span className="font-semibold">{s.name}</span>
                <time dateTime={s.at} className="text-sm text-muted">
                  {startTime(s.at, zone)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>
        </>
      )}
      {tab === "modes" && (
      <section>
        <h2 className="font-display text-2xl font-extrabold">Race modes</h2>
        <p className="mt-1 text-sm text-muted">
          Start any mode now to override the schedule. It stays on until the next scheduled start. Times are {zoneName(zone)} time.
        </p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {races.map((race) => (
            <article key={race.id} className={`rounded-xl border bg-panel p-5 ${race.running ? "border-racing" : "border-line"}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-extrabold leading-tight">{race.name}</h3>
                  <p className="mt-1 text-sm text-muted">{race.trackName}</p>
                </div>
                {race.running ? (
                  <span className="shrink-0 rounded-full bg-racing px-3 py-1 text-xs font-bold uppercase text-ink">On now</span>
                ) : (
                  <form action={startNow} className="shrink-0">
                    <Back tab="now" />
                    <input type="hidden" name="id" value={race.id} />
                    <input type="hidden" name="name" value={race.name} />
                    <ConfirmButton
                      confirm={restartWarning(race.name)}
                      pending="Starting…"
                      className="rounded-md bg-racing px-4 py-2 text-sm font-bold text-ink hover:brightness-110 disabled:opacity-60"
                    >
                      Start now
                    </ConfirmButton>
                  </form>
                )}
              </div>
              <p className="mt-3 text-sm">{race.cars}</p>
              <a href={`/race-control?tab=setup&from=${race.id}`} className="mt-1 inline-block text-xs text-racing underline hover:text-yellow-300">
                Use as a starting point
              </a>
              <p className="mt-1 text-xs text-muted">
                {race.sessions.join(" · ")}
                {race.slots && ` · ${race.slots}`}
                {race.timeOfDay && ` · ${race.timeOfDay}`}
              </p>

              <form action={saveSchedule} className="mt-4 border-t border-line pt-4">
                <Back tab="modes" />
                <input type="hidden" name="id" value={race.id} />
                <input type="hidden" name="name" value={race.name} />
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
                  Weekly schedule
                  {race.otherSchedule && <span className="ml-2 normal-case text-yellow-300">(set in the panel, saving here replaces it)</span>}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {days.map((d) => (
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
                  <ConfirmButton pending="Saving…" className="rounded-md border border-line px-3 py-1.5 text-xs font-bold hover:border-cream disabled:opacity-60">
                    Save
                  </ConfirmButton>
                </div>
              </form>
              {(race.schedule || race.otherSchedule) && (
                <form action={unschedule} className="mt-2">
                  <Back tab="modes" />
                  <input type="hidden" name="id" value={race.id} />
                  <input type="hidden" name="name" value={race.name} />
                  <ConfirmButton pending="Removing…" className="text-xs text-muted underline hover:text-cream">
                    Take off the schedule
                  </ConfirmButton>
                </form>
              )}
            </article>
          ))}
        </div>
      </section>

      )}
      {tab === "setup" && (
      <RaceSetupForm model={model} fromName={races.find((r) => r.id === from)?.name} warning={restartWarning("this race")} />

      )}
    </div>
  );
}

function RaceSetupForm({
  model: { catalog, setup },
  fromName,
  warning,
}: {
  model: Ready;
  fromName?: string;
  warning: string;
}) {
  const field = "mt-1 w-full rounded-md border border-line bg-ink px-3 py-2 text-sm [color-scheme:dark]";
  const label = "block font-mono text-[11px] font-bold uppercase tracking-widest text-muted";
  const picked = `${setup.track}|${setup.layout}`;
  return (
    <section id="setup" className="scroll-mt-24 rounded-xl border border-line bg-panel p-6">
      <h2 className="font-display text-2xl font-extrabold">Set up a race</h2>
      <p className="mt-1 text-sm text-muted">
        {fromName ? `Starting from ${fromName}. ` : ""}
        Pick a track and any cars on the server, then start it now or save it as a mode. Saving with a mode&apos;s name
        changes that mode.
      </p>
      <form action={setUpRace} className="mt-5 space-y-5">
        <Back tab="setup" />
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
                <span className="block truncate rounded-md border border-line px-3 py-1.5 text-sm text-muted peer-checked:border-racing peer-checked:bg-racing/15 peer-checked:text-cream peer-focus-visible:ring-2 peer-focus-visible:ring-white">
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
            className="rounded-md bg-racing px-5 py-2 text-sm font-bold text-ink hover:brightness-110 disabled:opacity-60"
          >
            Start now
          </ConfirmButton>
          <ConfirmButton
            name="intent"
            value="save"
            pending="Working…"
            className="rounded-md border border-line px-5 py-2 text-sm font-bold hover:border-cream disabled:opacity-60"
          >
            Save as a mode
          </ConfirmButton>
        </div>
      </form>
    </section>
  );
}
