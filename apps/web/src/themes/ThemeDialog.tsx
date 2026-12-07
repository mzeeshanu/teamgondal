"use client";

import { useEffect, useRef, useState } from "react";
import type { ThemeId } from "@tg/contracts/themes";
import { savePrefs, sizes, usePrefs, type Size } from "./prefs";
import { ThemeChoices } from "./ThemeChoices";
import { currentTheme, INTRO_KEY, OPEN_DIALOG, previewTheme, saveTheme } from "./theme";

/**
 * The theme picker, opened from the theme button in either frame. Picking a card (or a size) previews it
 * on the page behind; Save keeps it, Cancel (or Escape) puts back what was there.
 */
export function ThemeDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [before, setBefore] = useState<ThemeId>("auto");
  const [picked, setPicked] = useState<ThemeId>("auto");
  const prefs = usePrefs();
  const [size, setSize] = useState<Size>(prefs.size);
  const showSize = (z: Size) => {
    setSize(z);
    document.documentElement.dataset.size = z;
  };

  useEffect(() => {
    const open = () => {
      const now = currentTheme();
      setBefore(now);
      setPicked(now);
      setSize((document.documentElement.dataset.size as Size | undefined) ?? "auto");
      ref.current?.showModal();
    };
    window.addEventListener(OPEN_DIALOG, open);
    return () => window.removeEventListener(OPEN_DIALOG, open);
  }, []);

  const pick = (id: ThemeId) => {
    setPicked(id);
    previewTheme(id);
  };
  const cancel = () => {
    previewTheme(before);
    document.documentElement.dataset.size = prefs.size;
    ref.current?.close();
  };
  const save = () => {
    saveTheme(picked);
    if (size !== prefs.size) savePrefs({ ...prefs, size });
    try {
      localStorage.setItem(INTRO_KEY, "done");
    } catch {}
    ref.current?.close();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="theme-title"
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
      onClick={(e) => e.target === ref.current && cancel()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line bg-panel p-0 text-cream backdrop:bg-black/70"
    >
      <div className="p-5 sm:p-6">
        <p className="kicker">Appearance</p>
        <h2 id="theme-title" className="font-display mt-2 text-2xl font-black">
          Pick your <span className="text-racing">cockpit</span>
        </h2>
        <p className="mt-1 text-sm text-muted">The page behind shows each one as you pick it. Same pages, same data: only the menu changes.</p>
        <div className="mt-5">
          <ThemeChoices value={picked} onChange={pick} name="theme-dialog" />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p id="theme-size" className="font-display text-sm font-black [font-stretch:110%]">
            Size
          </p>
          <div role="radiogroup" aria-labelledby="theme-size" className="flex flex-wrap gap-1.5">
            {sizes.map((z) => (
              <button
                key={z.id}
                type="button"
                role="radio"
                aria-checked={size === z.id}
                title={z.detail}
                onClick={() => showSize(z.id)}
                className={`inline-flex h-9 items-center rounded-full border px-3.5 text-sm font-bold transition ${
                  size === z.id ? "border-racing bg-racing text-ink" : "border-line text-muted hover:text-cream"
                }`}
              >
                {z.name}
              </button>
            ))}
          </div>
          <p className="basis-full text-xs text-muted">{sizes.find((z) => z.id === size)?.detail}</p>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={cancel} className="rounded-md border border-line px-5 py-2.5 text-sm font-bold hover:border-cream">
            Cancel
          </button>
          <button type="button" onClick={save} className="rounded-md bg-racing px-5 py-2.5 text-sm font-bold text-ink hover:brightness-110">
            Save
          </button>
        </div>
      </div>
    </dialog>
  );
}
