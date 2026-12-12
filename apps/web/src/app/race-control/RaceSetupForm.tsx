"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ConfirmButton } from "@/components/ConfirmButton";
import type { Catalog, RaceSetup } from "@tg/contracts";

type Props = {
  catalog: Catalog;
  setup: Omit<RaceSetup, "name">;
  fromName?: string;
  preselectedTrack?: string;
  preselectedLayout?: string;
  preselectedCars?: string[];
  warning: string;
  action: (formData: FormData) => Promise<void>;
};

export function RaceSetupForm({
  catalog,
  setup,
  fromName,
  preselectedTrack,
  preselectedLayout,
  preselectedCars,
  warning,
  action,
}: Props) {
  const initialTrack = useMemo(() => {
    if (preselectedTrack) {
      const exact = catalog.tracks.find(
        (t) => t.track === preselectedTrack && (preselectedLayout === undefined || t.layout === preselectedLayout),
      );
      if (exact) return `${exact.track}|${exact.layout}`;
      const anyLayout = catalog.tracks.find((t) => t.track === preselectedTrack);
      if (anyLayout) return `${anyLayout.track}|${anyLayout.layout}`;
    }
    const fromSetup = catalog.tracks.find((t) => t.track === setup.track && t.layout === setup.layout);
    if (fromSetup) return `${fromSetup.track}|${fromSetup.layout}`;
    return catalog.tracks[0] ? `${catalog.tracks[0].track}|${catalog.tracks[0].layout}` : "";
  }, [catalog.tracks, preselectedTrack, preselectedLayout, setup.track, setup.layout]);

  const initialCars = useMemo(() => {
    const installed = new Set(catalog.cars.map((c) => c.id));
    if (preselectedCars?.length) {
      const valid = preselectedCars.filter((c) => installed.has(c));
      if (valid.length > 0) return valid;
    }
    return setup.cars.filter((c) => installed.has(c));
  }, [catalog.cars, preselectedCars, setup.cars]);

  const [selectedTrack, setSelectedTrack] = useState(initialTrack);
  const [trackQuery, setTrackQuery] = useState("");
  const [selectedCars, setSelectedCars] = useState<string[]>(initialCars);
  const [carQuery, setCarQuery] = useState("");

  const field = "mt-1 w-full rounded-md border border-line bg-ink px-3 py-2 text-sm [color-scheme:dark]";
  const label = "block font-mono text-[11px] font-bold uppercase tracking-widest text-muted";

  const filteredTracks = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    const list = catalog.tracks.filter(
      (t) => !q || t.name.toLowerCase().includes(q) || t.track.toLowerCase().includes(q) || t.layout.toLowerCase().includes(q),
    );
    // Keep the currently selected track in the select options even if the filter excludes it.
    if (selectedTrack && !list.some((t) => `${t.track}|${t.layout}` === selectedTrack)) {
      const current = catalog.tracks.find((t) => `${t.track}|${t.layout}` === selectedTrack);
      if (current) return [current, ...list];
    }
    return list;
  }, [catalog.tracks, trackQuery, selectedTrack]);

  const filteredCars = useMemo(() => {
    const q = carQuery.trim().toLowerCase();
    return catalog.cars.filter((c) => !q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
  }, [catalog.cars, carQuery]);

  const carName = useMemo(() => new Map(catalog.cars.map((c) => [c.id, c.name])), [catalog.cars]);
  const selectedSet = useMemo(() => new Set(selectedCars), [selectedCars]);

  function toggleCar(id: string) {
    setSelectedCars((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }

  return (
    <section id="setup" className="scroll-mt-24 rounded-xl border border-line bg-panel p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold">Set up a race</h2>
          <p className="mt-1 text-sm text-muted">
            {fromName ? `Starting from ${fromName}. ` : ""}
            Pick a track and any cars on the server, then start it now or save it as a mode. Saving with a mode&apos;s name
            changes that mode.
          </p>
        </div>
        <Link
          href="/race-control?tab=upload"
          className="shrink-0 rounded-md border border-line px-3.5 py-2 text-xs font-bold hover:border-racing hover:text-racing transition"
        >
          + Upload track or car
        </Link>
      </div>

      <form action={action} className="mt-5 space-y-5">
        <input type="hidden" name="tab" value="setup" />
        {selectedCars.map((id) => (
          <input key={id} type="hidden" name="cars" value={id} />
        ))}

        <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
          <div>
            <label className={label} htmlFor="setup-name">
              Name
            </label>
            <input id="setup-name" name="name" required maxLength={60} defaultValue="Quick Race" className={field} />
          </div>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className={label} htmlFor="setup-track">
                Track ({catalog.tracks.length})
              </label>
              <input
                type="search"
                value={trackQuery}
                onChange={(e) => setTrackQuery(e.target.value)}
                placeholder="Filter tracks…"
                aria-label="Filter tracks"
                className="w-44 rounded-md border border-line bg-ink px-2 py-0.5 text-xs"
              />
            </div>
            <select
              id="setup-track"
              name="track"
              value={selectedTrack}
              onChange={(e) => setSelectedTrack(e.target.value)}
              className={field}
            >
              {filteredTracks.map((t) => (
                <option key={`${t.track}|${t.layout}`} value={`${t.track}|${t.layout}`}>
                  {t.name} ({Math.min(t.slots, catalog.maxClients)} grid slots)
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className={label}>
              Cars ({selectedCars.length} selected · {catalog.cars.length} on server)
            </legend>
            <div className="flex items-center gap-2">
              <input
                type="search"
                value={carQuery}
                onChange={(e) => setCarQuery(e.target.value)}
                placeholder="Filter cars…"
                aria-label="Filter cars"
                className="w-48 rounded-md border border-line bg-ink px-2.5 py-1 text-xs"
              />
              {selectedCars.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCars([])}
                  className="text-xs text-muted underline hover:text-cream"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {selectedCars.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedCars.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleCar(id)}
                  title="Remove car"
                  className="inline-flex items-center gap-1.5 rounded-full border border-racing/70 bg-racing/15 px-2.5 py-0.5 text-xs font-semibold text-cream hover:bg-racing/30"
                >
                  <span className="max-w-48 truncate">{carName.get(id) ?? id}</span>
                  <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}

          <p className="mt-1.5 text-xs text-muted">The grid fills every slot, taking the cars in turn.</p>
          <div className="mt-2 grid max-h-72 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCars.map((c) => {
              const checked = selectedSet.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleCar(c.id)}
                  className={`truncate rounded-md border px-3 py-1.5 text-left text-sm transition ${
                    checked
                      ? "border-racing bg-racing/15 text-cream"
                      : "border-line text-muted hover:border-cream/40 hover:text-cream"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
            {filteredCars.length === 0 && (
              <p className="col-span-full py-3 text-xs text-muted">
                No cars match &ldquo;{carQuery}&rdquo;.{" "}
                <Link href="/race-control?tab=upload" className="text-racing underline">
                  Upload it?
                </Link>
              </p>
            )}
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
