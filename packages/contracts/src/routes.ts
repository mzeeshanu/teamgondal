// The two tabs and the five sections both share, in menu order. Each section is a tile on that
// tab's home and a page of its own: /leaderboard on ours, /elite/leaderboard on Elite's.
// Routing only: no names, copy or styling (those come from content and the themes).

export const tabs = ["gondal", "elite"] as const;
export type Tab = (typeof tabs)[number];

export const sections = [
  { key: "leaderboard", label: "Leaderboard" },
  { key: "races", label: "Races" },
  { key: "live", label: "Live" },
  { key: "drivers", label: "Drivers" },
  { key: "about", label: "About" },
] as const;

export type SectionKey = (typeof sections)[number]["key"];
export const sectionKeys = sections.map((s) => s.key) as SectionKey[];

export const isTab = (v: unknown): v is Tab => tabs.includes(v as Tab);
export const tabHome = (tab: Tab) => (tab === "elite" ? "/elite" : "/");
export const sectionHref = (tab: Tab, key: SectionKey) => (tab === "elite" ? `/elite/${key}` : `/${key}`);
export const tabOf = (path: string): Tab => (path === "/elite" || path.startsWith("/elite/") ? "elite" : "gondal");

/** The section a path is on, if any. */
export function sectionOf(path: string): SectionKey | null {
  const rest = tabOf(path) === "elite" ? path.slice("/elite".length) : path;
  const key = rest.split("/")[1];
  return sections.find((s) => s.key === key)?.key ?? null;
}

/** The same page on the other tab: a section keeps its section, anything else goes to that tab's home. */
export function samePageOn(path: string, tab: Tab) {
  const section = sectionOf(path);
  return section ? sectionHref(tab, section) : tabHome(tab);
}
