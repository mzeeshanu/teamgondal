// Cached reads of the panel's races for public pages. Race control reads live instead.
import { unstable_cache } from "next/cache";
import { listRaces, panelConfigured, panelStats, raceDetail, type PanelRace, type RaceDetail } from "./acPanel";
import type { PanelStats } from "./panelStats";

const cachedRaces = unstable_cache(listRaces, ["ac-races"], { revalidate: 120, tags: ["ac-races"] });
const cachedDetail = unstable_cache(raceDetail, ["ac-race-detail"], { revalidate: 900, tags: ["ac-races"] });

/** Races we show as modes: the ones saved in tools/ac/presets.json, plus anything else in the panel. */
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

const cachedStats = unstable_cache(panelStats, ["ac-stats"], { revalidate: 60, tags: ["ac-stats"] });

/** Our server's best laps and driver totals, or null when the panel can't be read. */
export async function publicStats(): Promise<PanelStats | null> {
  if (!panelConfigured()) return null;
  return cachedStats().catch(() => null);
}
