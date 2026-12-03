import { site } from "@/lib/site";

// teamgondal.com/discord: a short link that always points at the current invite,
// so the link we share never changes when the invite does. Falls back to /join.
export function GET() {
  return Response.redirect(site.discordInvite || new URL("/about#join", site.url).toString(), 307);
}
