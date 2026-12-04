import { bff } from "@/data/bff";

// The current track's map image, read through the BFF. ?t=<track>/<layout> only busts caches.

export async function GET(request: Request) {
  const track = new URL(request.url).searchParams.get("t") ?? "";
  if (!/^[\w./-]{0,120}$/.test(track)) return new Response("Bad track", { status: 400 });
  try {
    const res = await fetch(bff.url(`/v1/live/map?t=${encodeURIComponent(track)}`), {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return new Response("Map unavailable", { status: 502 });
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
