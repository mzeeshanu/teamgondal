// The five sections both tabs share, in menu order. Each one is a tile on that tab's home page and a page
// of its own: /leaderboard on ours, /elite/leaderboard on Elite's. Safe to import anywhere.

export type Tab = "gondal" | "elite";

export const sections = [
  { key: "leaderboard", label: "Leaderboard" },
  { key: "races", label: "Races" },
  { key: "live", label: "Live" },
  { key: "drivers", label: "Drivers" },
  { key: "about", label: "About" },
] as const;

export type SectionKey = (typeof sections)[number]["key"];

export const tabHome = (tab: Tab) => (tab === "elite" ? "/elite" : "/");
export const sectionHref = (tab: Tab, key: SectionKey) => (tab === "elite" ? `/elite/${key}` : `/${key}`);
export const tabOf = (path: string): Tab => (path === "/elite" || path.startsWith("/elite/") ? "elite" : "gondal");

/** The same page on the other tab: a section keeps its section, anything else goes to the other home. */
export function samePageOn(path: string, tab: Tab) {
  const rest = tabOf(path) === "elite" ? path.slice("/elite".length) : path;
  const key = rest.split("/")[1];
  const section = sections.find((s) => s.key === key);
  return section ? sectionHref(tab, section.key) : tabHome(tab);
}
