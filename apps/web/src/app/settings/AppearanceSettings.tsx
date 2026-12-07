"use client";

import { useEffect, useState } from "react";
import { sections, type SectionKey } from "@tg/contracts/routes";
import type { ThemeId } from "@tg/contracts/themes";
import { accents, defaultPrefs, motions, savePrefs, sizes, usePrefs, type Prefs } from "@/themes/prefs";
import { ThemeChoices } from "@/themes/ThemeChoices";
import { currentTheme, INTRO_KEY, saveTheme } from "@/themes/theme";

const labelOf = Object.fromEntries(sections.map((s) => [s.key, s.label])) as Record<SectionKey, string>;

const card = "rounded-xl border border-line bg-panel p-5 md:p-6";
const h2 = "font-display text-xl font-extrabold";
const chip = (on: boolean) =>
  `inline-flex h-10 items-center rounded-full border px-4 text-sm font-bold transition ${
    on ? "border-racing bg-racing text-ink" : "border-line text-muted hover:text-cream"
  }`;
const small =
  "grid h-9 w-9 place-items-center rounded-md border border-line text-cream transition hover:border-racing hover:text-racing disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-line disabled:hover:text-cream";

/** Everything a visitor can change, saved on this device as soon as it changes. */
export function AppearanceSettings() {
  const prefs = usePrefs();
  const [theme, setTheme] = useState<ThemeId>("auto");
  const [status, setStatus] = useState("");
  useEffect(() => setTheme(currentTheme()), []);

  const update = (patch: Partial<Prefs>, message = "Saved.") => {
    savePrefs({ ...prefs, ...patch });
    setStatus(message);
  };
  const move = (key: SectionKey, by: -1 | 1) => {
    const order = [...prefs.order];
    const i = order.indexOf(key);
    const j = i + by;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    update({ order }, `${labelOf[key]} moved ${by < 0 ? "up" : "down"}.`);
  };
  const shown = prefs.order.filter((k) => !prefs.hidden.includes(k));

  return (
    <div className="space-y-6">
      <section aria-labelledby="look" className={card}>
        <h2 id="look" className={h2}>
          Look
        </h2>
        <p className="mt-1 text-sm text-muted">How you get around the site. Every page and every number stay the same.</p>
        <div className="mt-5">
          <ThemeChoices
            value={theme}
            name="theme-settings"
            onChange={(id) => {
              setTheme(id);
              saveTheme(id);
              try {
                localStorage.setItem(INTRO_KEY, "done");
              } catch {}
              setStatus("Saved.");
            }}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="menu" className={card}>
          <h2 id="menu" className={h2}>
            Menu
          </h2>
          <p className="mt-1 text-sm text-muted">Order and show the sections. Used by the game menu and the timing tower; the steering dock keeps its wheel layout.</p>
          <ol className="mt-4 divide-y divide-line rounded-lg border border-line">
            {prefs.order.map((key, i) => {
              const hidden = prefs.hidden.includes(key);
              const last = !hidden && shown.length === 1;
              return (
                <li key={key} className={`flex items-center gap-3 px-4 py-2.5 transition ${hidden ? "opacity-50" : ""}`}>
                  <span className="w-6 font-mono text-sm font-bold text-racing">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 font-semibold">{labelOf[key]}</span>
                  <button type="button" className={small} disabled={i === 0} onClick={() => move(key, -1)} aria-label={`Move ${labelOf[key]} up`}>
                    <Chevron up />
                  </button>
                  <button
                    type="button"
                    className={small}
                    disabled={i === prefs.order.length - 1}
                    onClick={() => move(key, 1)}
                    aria-label={`Move ${labelOf[key]} down`}
                  >
                    <Chevron />
                  </button>
                  <button
                    type="button"
                    aria-pressed={!hidden}
                    disabled={last}
                    title={last ? "One section has to stay" : undefined}
                    onClick={() =>
                      update(
                        { hidden: hidden ? prefs.hidden.filter((k) => k !== key) : [...prefs.hidden, key] },
                        `${labelOf[key]} ${hidden ? "shown" : "hidden"}.`,
                      )
                    }
                    className={`${chip(!hidden)} w-24 justify-center disabled:cursor-not-allowed`}
                  >
                    {hidden ? "Hidden" : "Shown"}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-muted">Race control and Settings always sit at the bottom of the game menu.</p>
        </section>

        <div className="space-y-6">
          <section aria-labelledby="accent" className={card}>
            <h2 id="accent" className={h2}>
              Accent colour
            </h2>
            <div role="radiogroup" aria-labelledby="accent" className="mt-4 flex flex-wrap gap-3">
              {accents.map((a) => {
                const on = prefs.accent === a.hex;
                return (
                  <button
                    key={a.hex}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={a.name}
                    title={a.name}
                    onClick={() => update({ accent: a.hex }, `Accent: ${a.name}.`)}
                    className={`h-11 w-11 rounded-full border-[3px] transition ${on ? "border-cream" : "border-transparent hover:border-cream/40"}`}
                    style={{ background: a.hex }}
                  />
                );
              })}
            </div>
          </section>

          <section aria-labelledby="motion" className={card}>
            <h2 id="motion" className={h2}>
              Motion
            </h2>
            <div role="radiogroup" aria-labelledby="motion" className="mt-4 flex flex-wrap gap-2">
              {motions.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={prefs.motion === m.id}
                  onClick={() => update({ motion: m.id }, `Motion: ${m.name}.`)}
                  className={chip(prefs.motion === m.id)}
                >
                  {m.name}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">{motions.find((m) => m.id === prefs.motion)?.detail}</p>
          </section>

          <section aria-labelledby="size" className={card}>
            <h2 id="size" className={h2}>
              Size
            </h2>
            <p className="mt-1 text-sm text-muted">How big text and buttons are. Smaller shows more of the clips behind.</p>
            <div role="radiogroup" aria-labelledby="size" className="mt-4 flex flex-wrap gap-2">
              {sizes.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  role="radio"
                  aria-checked={prefs.size === z.id}
                  onClick={() => update({ size: z.id }, `Size: ${z.name}.`)}
                  className={chip(prefs.size === z.id)}
                >
                  {z.name}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">{sizes.find((z) => z.id === prefs.size)?.detail}</p>
          </section>

          <section aria-labelledby="start" className={card}>
            <h2 id="start" className={h2}>
              Start on
            </h2>
            <p className="mt-1 text-sm text-muted">Which tab opens when you come to the site.</p>
            <div role="radiogroup" aria-labelledby="start" className="mt-4 flex flex-wrap gap-2">
              {(
                [
                  ["gondal", "Team Gondal"],
                  ["elite", "Elite"],
                ] as const
              ).map(([id, name]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={prefs.start === id}
                  onClick={() => update({ start: id }, `Start on ${name}.`)}
                  className={chip(prefs.start === id)}
                >
                  {name}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => update(defaultPrefs, "Back to the defaults.")}
          className="rounded-md border border-line px-5 py-2.5 text-sm font-bold hover:border-cream"
        >
          Reset to defaults (keeps your look)
        </button>
        <p className="h-5 text-sm text-green-400" role="status">
          {status}
        </p>
      </div>
    </div>
  );
}

function Chevron({ up = false }: { up?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? "m18 15-6-6-6 6" : "m6 9 6 6 6-6"} />
    </svg>
  );
}
