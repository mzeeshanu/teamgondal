// The visitor's personal settings: menu order, hidden sections, accent colour, motion and which tab
// to start on. Saved on this device (localStorage) until accounts exist. Accent and motion are put on
// <html> before paint by ThemeScript, so they never flash.
import { useSyncExternalStore } from "react";
import { sectionKeys, type SectionKey, type Tab } from "@tg/contracts/routes";
import { PREFS_KEY } from "./theme";

export { PREFS_KEY };

const CHANGED = "tg:prefs";

export const accents = [
  { hex: "#ffd100", name: "Gondal yellow" },
  { hex: "#ff8a1f", name: "Papaya" },
  { hex: "#5eead4", name: "Ice" },
  { hex: "#4ade80", name: "Signal green" },
] as const;

export const motions = [
  { id: "full", name: "Full", detail: "Clips play behind with transitions, the track moves and pages slide in." },
  { id: "calm", name: "Calm", detail: "A still photo instead of clips; pages still fade in." },
  { id: "off", name: "Off", detail: "Nothing moves." },
] as const;
export type Motion = (typeof motions)[number]["id"];

export type Prefs = {
  order: SectionKey[];
  hidden: SectionKey[];
  accent: string;
  motion: Motion;
  start: Tab;
};

export const defaultPrefs: Prefs = { order: [...sectionKeys], hidden: [], accent: accents[0].hex, motion: "full", start: "gondal" };

/** Anything stored is checked: unknown keys dropped, missing sections put back at the end. */
export function cleanPrefs(raw: unknown): Prefs {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Prefs, unknown>>;
  const known = (k: unknown): k is SectionKey => sectionKeys.includes(k as SectionKey);
  const order = Array.isArray(v.order) ? [...new Set(v.order.filter(known))] : [];
  for (const k of sectionKeys) if (!order.includes(k)) order.push(k);
  const hidden = Array.isArray(v.hidden) ? [...new Set(v.hidden.filter(known))] : [];
  return {
    order,
    // At least one section stays in the menu.
    hidden: hidden.length >= sectionKeys.length ? [] : hidden,
    accent: accents.some((a) => a.hex === v.accent) ? (v.accent as string) : defaultPrefs.accent,
    motion: motions.some((m) => m.id === v.motion) ? (v.motion as Motion) : defaultPrefs.motion,
    start: v.start === "elite" ? "elite" : "gondal",
  };
}

let cachedRaw: string | null | undefined;
let cached = defaultPrefs;

function read(): Prefs {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(PREFS_KEY);
  } catch {
    /* private mode */
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cached = cleanPrefs(raw ? JSON.parse(raw) : null);
    } catch {
      cached = defaultPrefs;
    }
  }
  return cached;
}

/** Puts accent and motion on <html>. ThemeScript does the same before paint. */
export function applyPrefs(p: Prefs) {
  const html = document.documentElement;
  if (p.accent === defaultPrefs.accent) html.style.removeProperty("--color-racing");
  else html.style.setProperty("--color-racing", p.accent);
  html.dataset.motion = p.motion;
}

export function savePrefs(p: Prefs) {
  const clean = cleanPrefs(p);
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(clean));
  } catch {
    cachedRaw = undefined;
    cached = clean;
  }
  applyPrefs(clean);
  window.dispatchEvent(new Event(CHANGED));
}

const subscribe = (fn: () => void) => {
  const onStorage = (e: StorageEvent) => e.key === PREFS_KEY && (applyPrefs(read()), fn());
  window.addEventListener(CHANGED, fn);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGED, fn);
    window.removeEventListener("storage", onStorage);
  };
};

/** The saved settings; the defaults while rendering on the server. */
export const usePrefs = () => useSyncExternalStore(subscribe, read, () => defaultPrefs);

/** Sections in the visitor's order, without the hidden ones. */
export function arrange<T extends { key: SectionKey }>(items: T[], p: Prefs): T[] {
  const byKey = new Map(items.map((i) => [i.key, i]));
  return p.order.filter((k) => !p.hidden.includes(k)).flatMap((k) => (byKey.has(k) ? [byKey.get(k)!] : []));
}
