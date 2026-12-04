"use client";
// What the game menu's background is looking at. The home menu announces the item under the pointer
// (or keyboard focus); the world pans to that item's spot on the track.
import { useEffect, useState, useSyncExternalStore } from "react";
import type { SectionKey } from "@tg/contracts/routes";

export type FocusKey = SectionKey | "rc" | "settings" | "other";

const FOCUS = "tg:game-focus";

export const announceFocus = (key: FocusKey | null) => window.dispatchEvent(new CustomEvent(FOCUS, { detail: key }));

export function useAnnouncedFocus() {
  const [key, setKey] = useState<FocusKey | null>(null);
  useEffect(() => {
    const on = (e: Event) => setKey((e as CustomEvent<FocusKey | null>).detail);
    window.addEventListener(FOCUS, on);
    return () => window.removeEventListener(FOCUS, on);
  }, []);
  return key;
}

/** Where the camera sits for each item: zoom and offset into the photo. */
export const shots: Record<FocusKey, { scale: number; x: number; y: number }> = {
  live: { scale: 1.24, x: -6, y: -3 },
  races: { scale: 1.16, x: -4, y: 1 },
  leaderboard: { scale: 1.06, x: 0, y: 0 },
  drivers: { scale: 1.12, x: 3, y: 2 },
  about: { scale: 1.08, x: 4, y: -1 },
  rc: { scale: 1.18, x: -2, y: 4 },
  settings: { scale: 1.1, x: 0, y: 3 },
  other: { scale: 1.1, x: 0, y: 0 },
};

const reduce = "(prefers-reduced-motion: reduce)";
const subscribe = (fn: () => void) => {
  const m = window.matchMedia(reduce);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};

/** The system asks for less motion and the visitor hasn't chosen a motion setting. */
export const useSystemCalm = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(reduce).matches && !document.documentElement.dataset.motion,
    () => false,
  );
