"use client";

import { useEffect, useState } from "react";
import type { ThemeId } from "@tg/contracts/themes";
import { ThemePreview } from "./Previews";
import { INTRO_KEY, openThemeDialog, savedTheme, saveTheme } from "./theme";

/** A small card on a first visit: try the game menu, timing tower or steering dock. Shown once. */
export function ThemeIntro() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      setShow(!savedTheme() && !localStorage.getItem(INTRO_KEY));
    } catch {
      setShow(false);
    }
  }, []);

  if (!show) return null;
  const done = (id?: ThemeId) => {
    if (id) saveTheme(id);
    try {
      localStorage.setItem(INTRO_KEY, "done");
    } catch {}
    setShow(false);
  };

  return (
    <aside
      aria-label="Choose a theme"
      className="theme-intro fixed right-4 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-panel p-4 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-base font-black">
            Pick your <span className="text-racing">cockpit</span>
          </p>
          <p className="mt-0.5 text-xs text-muted">Three ways to get around. Change it any time in Settings.</p>
        </div>
        <button type="button" onClick={() => done()} aria-label="Close" className="-mt-1 -mr-1 rounded p-1 text-muted hover:text-cream">
          ✕
        </button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(["game", "tower", "dock"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => done(id)}
            className="rounded-lg border border-line bg-ink p-2 text-left hover:border-racing"
          >
            <ThemePreview id={id} className="w-full rounded" />
            <span className="mt-1.5 block font-mono text-[10px] font-bold tracking-widest uppercase">{id === "game" ? "Game menu" : id === "tower" ? "Timing tower" : "Steering dock"}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs">
        <button type="button" onClick={() => done()} className="text-muted hover:text-cream">
          Keep auto
        </button>
        <button
          type="button"
          onClick={() => {
            done();
            openThemeDialog();
          }}
          className="font-semibold text-racing hover:underline"
        >
          More options →
        </button>
      </div>
    </aside>
  );
}
