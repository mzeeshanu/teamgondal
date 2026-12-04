// The Statistics page of an AssettoHosting panel carries its numbers as JSON (id="stats-data").
// Both our panel and Elite's have it: best laps per track and every driver's totals.

import type { PanelDriver, TrackRecords } from "@tg/contracts";

export type PanelStats = { records: TrackRecords[]; drivers: PanelDriver[] };

export function parseStats(html: string): PanelStats {
  const m = html.match(/<script type="application\/json" id="stats-data">([\s\S]*?)<\/script>/);
  if (!m) return { records: [], drivers: [] };
  const stats = JSON.parse(m[1]) as { laps?: TrackRecords[] | null; drivers?: PanelDriver[] | null };
  return {
    records: (stats.laps ?? []).filter((g) => g.records?.length),
    drivers: (stats.drivers ?? []).sort((a, b) => b.driving - a.driving),
  };
}

export function lapTime(ms: number) {
  const m = Math.floor(ms / 60000);
  const s = ((ms % 60000) / 1000).toFixed(3).padStart(6, "0");
  return `${m}:${s}`;
}
