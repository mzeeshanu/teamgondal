import { acServer } from "@/lib/acServer";

// The current track's map image from the hosting panel, served from teamgondal.com.
// ?t=<track>/<layout> only busts caches when the track changes; the panel decides which map it is.

export async function GET(request: Request) {
  const track = new URL(request.url).searchParams.get("t") ?? "";
  if (!/^[\w./-]{0,120}$/.test(track)) return new Response("Bad track", { status: 400 });
  try {
    const res = await fetch(`${acServer.panelUrl}/public/live/map.png?t=${encodeURIComponent(track)}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) {
      return new Response("Map unavailable", { status: 502 });
    }
    return new Response(res.body, {
      headers: {
        "content-type": res.headers.get("content-type") ?? "image/png",
        "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return new Response("Map unavailable", { status: 502 });
  }
}
