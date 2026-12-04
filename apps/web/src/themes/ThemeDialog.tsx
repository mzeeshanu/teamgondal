"use client";

import { useEffect, useRef, useState } from "react";
import type { ThemeId } from "@tg/contracts/themes";
import { ThemeChoices } from "./ThemeChoices";
import { currentTheme, INTRO_KEY, OPEN_DIALOG, previewTheme, saveTheme } from "./theme";

/**
 * The theme picker, opened from the theme button in either frame. Picking a card previews it on
 * the page behind; Save keeps it, Cancel (or Escape) puts back what was there.
 */
export function ThemeDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [before, setBefore] = useState<ThemeId>("auto");
  const [picked, setPicked] = useState<ThemeId>("auto");

  useEffect(() => {
    const open = () => {
      const now = currentTheme();
      setBefore(now);
      setPicked(now);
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
    ref.current?.close();
  };
  const save = () => {
    saveTheme(picked);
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
