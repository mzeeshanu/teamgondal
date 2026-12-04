// Cached reads of our panel's races and stats for public pages. Race control reads live instead,
// and clears these after every change.
import { swr } from "../lib/cache";
import { listRaces, panelConfigured, panelStats, raceDetail, type PanelRace, type RaceDetail } from "./acPanel";
import type { PanelStats } from "./panelStats";

const cachedRaces = swr(120_000, listRaces);
const cachedDetail = swr(900_000, raceDetail);
const cachedStats = swr(60_000, panelStats);

export function clearRaceCaches() {
  cachedRaces.clear();
  cachedDetail.clear();
}

/** Races we show as modes, each with its cars and track. Null when the panel can't be read. */
export async function publicRaces(): Promise<(PanelRace & { detail: RaceDetail | null })[] | null> {
  if (!panelConfigured()) return null;
  try {
    const races = await cachedRaces();
    const details = await Promise.all(races.map((r) => cachedDetail(r.id).catch(() => null)));
    return races.map((r, i) => ({ ...r, detail: details[i] }));
  } catch {
    return null;
  }
}

/** Our server's best laps and driver totals, or null when the panel can't be read. */
export async function publicStats(): Promise<PanelStats | null> {
  if (!panelConfigured()) return null;
  return cachedStats().catch(() => null);
}
