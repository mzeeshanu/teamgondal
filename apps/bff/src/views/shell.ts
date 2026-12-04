import type { LiveSummary, NavSection, ShellModel, Tab, TabNav } from "@tg/contracts";
import { sectionHref, sections } from "@tg/contracts";
import { orNull } from "../lib/cache";
import { gondalStatus } from "../sources/acServer";
import { content as readContent } from "../sources/api";
import { eliteLive, eliteRaces, eliteStats } from "../sources/elitePanel";
import { publicRaces, publicStats } from "../sources/gondalRaces";
import { lapTime, type PanelStats } from "../sources/panelStats";
import { brand, crew, site, tabClips, tabLink } from "./brands";
import { eliteSummary } from "./pages";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const best = (stats: PanelStats | null) => {
  const ms = stats?.records[0]?.records[0]?.ms;
  return ms ? lapTime(ms) : null;
};

function nav(tab: Tab, figures: Partial<Record<NavSection["key"], string | null>>): NavSection[] {
  return sections.map((s) => ({ key: s.key, label: s.label, href: sectionHref(tab, s.key), figure: figures[s.key] ?? null }));
}

export async function shell(siteUrl: string): Promise<ShellModel> {
  const content = await readContent();
  const [gStatus, gStats, gRaces, eStatus, eStats, eRaces] = await Promise.all([
    gondalStatus(),
    publicStats(),
    publicRaces(),
    orNull(eliteLive()),
    orNull(eliteStats()),
    orNull(eliteRaces()),
  ]);

  const gondalBrand = brand(content, "gondal");
  const eliteBrand = brand(content, "elite");
  const liveFigure = (live: LiveSummary | null) => (live ? `${live.players} on` : "Off");

  const gondal: TabNav = {
    brand: gondalBrand,
    ...tabLink(gondalBrand),
    sections: nav("gondal", {
      leaderboard: best(gStats),
      races: gRaces?.find((r) => r.running)?.name ?? null,
      live: liveFigure(gStatus),
      drivers: gStats ? String(gStats.drivers.length) : null,
      about: count(crew(content).length, "crew", "crew"),
    }),
    live: gStatus,
    // Ours to run; the page itself says when the panel login is missing.
    raceControl: { href: "/race-control", enabled: true },
    clips: tabClips(content, "gondal"),
  };

  const eLive = eliteSummary(eStatus);
  const elite: TabNav = {
    brand: eliteBrand,
    ...tabLink(eliteBrand),
    sections: nav("elite", {
      leaderboard: best(eStats),
      races: eRaces ? count(eRaces.length, "setup") : null,
      live: liveFigure(eLive),
      drivers: eStats ? String(eStats.drivers.length) : null,
    }),
    live: eLive,
    raceControl: { href: "/race-control", enabled: false },
    clips: tabClips(content, "elite"),
  };

  return { site: site(content, siteUrl), tabs: { gondal, elite } };
}
