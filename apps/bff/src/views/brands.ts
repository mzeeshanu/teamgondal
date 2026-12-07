// Content from the API, shaped into what the web app needs about each tab.
import type { ContentBundle } from "@tg/api-client";
import type { Brand, ClipAdminPage, CrewMember, HeroClip, Platform, SiteInfo, SocialLink, Tab, Video } from "@tg/contracts";
import { platforms, tabHome, tabs } from "@tg/contracts";
import { config, joinUrl } from "../config";
import type { ModLinks } from "../sources/acContent";

const link = (l: { platform: string; href: string; label: string }): SocialLink | null =>
  platforms.includes(l.platform as Platform) ? { platform: l.platform as Platform, href: l.href, label: l.label } : null;
const links = (ls: { platform: string; href: string; label: string }[]) => ls.map(link).filter((l): l is SocialLink => l !== null);

const servers = { gondal: config.gondal, elite: config.elite };

export function brand(content: ContentBundle, tab: Tab): Brand {
  const b = content.brands.find((x) => x.key === tab);
  if (!b) throw new Error(`No content for the ${tab} tab.`);
  return {
    key: tab,
    name: b.name,
    short: b.short,
    tagline: b.tagline,
    bio: b.bio,
    avatar: b.avatarUrl,
    poster: b.posterClip ?? null,
    discordUrl: b.discordInvite,
    joinUrl: joinUrl(servers[tab].host, servers[tab].httpPort),
    socials: links(b.links),
    ownSite: b.ownSite ?? null,
  };
}

export const brandAbout = (content: ContentBundle, tab: Tab) => content.brands.find((x) => x.key === tab)?.about ?? "";

/** Where links to a tab go: its own site when it has one, else its home here. */
export function tabLink(b: Brand) {
  return b.ownSite ? { href: b.ownSite, external: true } : { href: tabHome(b.key), external: false };
}

export function site(content: ContentBundle, url: string): SiteInfo {
  const b = content.brands.find((x) => x.key === "gondal");
  return {
    name: b?.name ?? "Team Gondal",
    tagline: b?.tagline ?? "",
    description: b?.description ?? "",
    url,
    socials: links(b?.links ?? []),
  };
}

export const crew = (content: ContentBundle): CrewMember[] =>
  content.crew.map((c) => ({
    name: c.name,
    handle: c.handle,
    role: c.role,
    bio: c.bio,
    avatar: c.avatarUrl ?? null,
    initials: c.initials,
    links: links(c.links),
  }));

export const videos = (content: ContentBundle): Video[] =>
  content.videos.map((v) => ({ id: v.youTubeId, title: v.title, by: v.by, views: v.views ?? null }));

const clip = (c: ContentBundle["heroClips"][number]): HeroClip => ({ name: c.name, credit: c.credit, title: c.title, video: c.youTubeId });

/** Each tab's footage: Elite's tab their clips, ours everything else. */
const clipsFor = (content: ContentBundle, tab: Tab) => {
  const elite = brand(content, "elite").name;
  return content.heroClips.filter((c) => (tab === "elite") === (c.credit === elite));
};

/** What plays behind a tab: its footage, less the clips switched off in the admin console. */
export const tabClips = (content: ContentBundle, tab: Tab): HeroClip[] => clipsFor(content, tab).filter((c) => !c.hidden).map(clip);

/** Admin console: every clip by tab, switched off or not. */
export const clipAdmin = (content: ContentBundle, canSave: boolean): ClipAdminPage => ({
  canSave,
  tabs: tabs.map((tab) => ({
    tab,
    name: brand(content, tab).name,
    clips: clipsFor(content, tab).map((c) => ({ ...clip(c), hidden: c.hidden ?? false })),
  })),
});

export const mods = (content: ContentBundle): ModLinks =>
  Object.fromEntries(content.mods.map((m) => [m.folder, { by: m.by ?? null, url: m.url ?? null }]));

export function playlist(content: ContentBundle) {
  const id = content.settings["featuredPlaylist.id"];
  return id ? { id, title: content.settings["featuredPlaylist.title"] ?? "", blurb: content.settings["featuredPlaylist.blurb"] ?? null } : null;
}

/** A list kept in one setting, items separated by |. */
export const settingList = (content: ContentBundle, key: string) =>
  (content.settings[key] ?? "").split("|").map((s) => s.trim()).filter(Boolean);
