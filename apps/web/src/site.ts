// The site's own identity, for metadata and the frame when the BFF can't be read. Everything else
// (names, bios, links) is content and comes from the BFF.
export const site = {
  name: "Team Gondal",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://teamgondal.com",
} as const;
