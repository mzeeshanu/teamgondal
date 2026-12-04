import { bff } from "@/data/bff";

// teamgondal.com/discord: a short link that always points at the current invite (kept in the
// content store), so the link we share never changes when the invite does.
export async function GET(request: Request) {
  const shell = await bff.shell().catch(() => null);
  const invite = shell?.tabs.gondal.brand.discordUrl;
  return Response.redirect(invite || new URL("/about#discord", request.url).toString(), 307);
}
