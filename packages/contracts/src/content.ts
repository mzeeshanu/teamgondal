// Editorial content as the web app receives it. Stored in the API's Content module.
import { z } from "zod";

export const platforms = ["youtube", "instagram", "tiktok", "discord", "web", "twitch"] as const;
export const Platform = z.enum(platforms);
export type Platform = z.infer<typeof Platform>;

export const SocialLink = z.object({ platform: Platform, href: z.string(), label: z.string() });
export type SocialLink = z.infer<typeof SocialLink>;

export const CrewMember = z.object({
  name: z.string(),
  handle: z.string(),
  role: z.string(),
  bio: z.string(),
  /** Square image URL. Without one the card shows initials. */
  avatar: z.string().nullable(),
  initials: z.string(),
  links: z.array(SocialLink),
});
export type CrewMember = z.infer<typeof CrewMember>;

export const Video = z.object({ id: z.string(), title: z.string(), by: z.string(), views: z.string().nullable() });
export type Video = z.infer<typeof Video>;

export const Playlist = z.object({ id: z.string(), title: z.string(), blurb: z.string().nullable() });
export type Playlist = z.infer<typeof Playlist>;

/** A short muted clip behind a hero title. Files: /clips/<name>.mp4, <name>-m.mp4 (phones), <name>.jpg (poster). */
export const HeroClip = z.object({ name: z.string(), credit: z.string(), title: z.string(), video: z.string() });
export type HeroClip = z.infer<typeof HeroClip>;

export const Game = z.object({ name: z.string(), detail: z.string() });
export type Game = z.infer<typeof Game>;

/** A Discord server to showcase, with its live name and icon when Discord answers. */
export const DiscordServerCard = z.object({
  invite: z.string(),
  name: z.string(),
  icon: z.string().nullable(),
  blurb: z.string(),
  primary: z.boolean(),
});
export type DiscordServerCard = z.infer<typeof DiscordServerCard>;

/** One of the two tabs as a brand: who they are and where to find them. */
export const Brand = z.object({
  key: z.enum(["gondal", "elite"]),
  name: z.string(),
  short: z.string(),
  tagline: z.string(),
  bio: z.string(),
  avatar: z.string(),
  /** Hero and band background: a clip name (see HeroClip). */
  poster: z.string().nullable(),
  discordUrl: z.string(),
  /** Opens Content Manager straight into this tab's server. */
  joinUrl: z.string(),
  socials: z.array(SocialLink),
  /** Their own website, when they have one. Links to the tab then go there. */
  ownSite: z.string().nullable(),
});
export type Brand = z.infer<typeof Brand>;

export const SiteInfo = z.object({
  name: z.string(),
  tagline: z.string(),
  description: z.string(),
  url: z.string(),
  socials: z.array(SocialLink),
});
export type SiteInfo = z.infer<typeof SiteInfo>;

/** Admin console: every clip, grouped by the tab it plays behind, and whether it is switched off. */
export const ClipAdminPage = z.object({
  /** False when the BFF has no admin key for the API: the list shows, saving is refused. */
  canSave: z.boolean(),
  tabs: z.array(
    z.object({
      tab: z.enum(["gondal", "elite"]),
      name: z.string(),
      clips: z.array(HeroClip.extend({ hidden: z.boolean() })),
    }),
  ),
});
export type ClipAdminPage = z.infer<typeof ClipAdminPage>;

/** Switches off exactly these clips (by name); every other clip shows. */
export const HiddenClipsRequest = z.object({ hidden: z.array(z.string().max(64)).max(500) });
export type HiddenClipsRequest = z.infer<typeof HiddenClipsRequest>;
