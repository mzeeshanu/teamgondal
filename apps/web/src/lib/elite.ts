// Elite Automotive Club, our friends' club. Safe to import anywhere (no secrets, no server calls).

const serverHost = process.env.NEXT_PUBLIC_ELITE_SERVER_HOST || "38.68.134.84";
const serverHttpPort = process.env.NEXT_PUBLIC_ELITE_SERVER_HTTP_PORT || "28283";

/** Their own website, once they have one: set NEXT_PUBLIC_ELITE_SITE_URL and every Elite link goes there. */
const ownSite = (process.env.NEXT_PUBLIC_ELITE_SITE_URL || "").replace(/\/$/, "");

export const elite = {
  name: "Elite Automotive Club",
  short: "Elite",
  avatar: "/crew/elite-automotive-club.jpg",
  bio: "Cinematic Assetto Corsa runs, real world car meets and the Techy Gondal Convoy series.",
  discordInvite: process.env.NEXT_PUBLIC_ELITE_DISCORD_INVITE || "https://discord.gg/3R7Znhz9j",
  youtube: "https://www.youtube.com/@PsykoPak",
  instagram: "https://www.instagram.com/elite.auto.club",
  ownSite,
  server: {
    host: serverHost,
    httpPort: Number(serverHttpPort),
    /** Opens Content Manager straight into their server. */
    joinUrl: `https://acstuff.ru/s/q:race/online/join?ip=${serverHost}&httpPort=${serverHttpPort}`,
  },
  /** Elite's own menu, shown in place of ours on their pages. */
  nav: [
    { href: "/elite/leaderboard", label: "Leaderboard" },
    { href: "/elite/races", label: "Races" },
    { href: "/elite/live", label: "Live" },
    { href: "/elite/drivers", label: "Drivers" },
    { href: "/elite/about", label: "About" },
  ],
  /** Where links to Elite point: their site when they have one, our Elite page until then. */
  href: ownSite || "/elite",
  external: Boolean(ownSite),
} as const;
