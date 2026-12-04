// Everything the site frame needs on every page: who we are and both tabs' menus.
// Both themes render this same model; only how it looks differs.
import { z } from "zod";
import { Brand, HeroClip, SiteInfo } from "./content";
import { LiveSummary } from "./racing";

export const NavSection = z.object({
  key: z.enum(["leaderboard", "races", "live", "drivers", "about"]),
  label: z.string(),
  href: z.string(),
  /** A live number to show beside the item (best lap, players on, drivers), or null. */
  figure: z.string().nullable(),
});
export type NavSection = z.infer<typeof NavSection>;

export const TabNav = z.object({
  brand: Brand,
  /** Where links to this tab go: its home here, or its own site. */
  href: z.string(),
  external: z.boolean(),
  sections: z.array(NavSection),
  live: LiveSummary.nullable(),
  raceControl: z.object({ href: z.string(), enabled: z.boolean() }),
  /** The clips behind this tab: the game menu's world and the home hero. */
  clips: z.array(HeroClip),
});
export type TabNav = z.infer<typeof TabNav>;

export const ShellModel = z.object({
  site: SiteInfo,
  tabs: z.object({ gondal: TabNav, elite: TabNav }),
});
export type ShellModel = z.infer<typeof ShellModel>;
