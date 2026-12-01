import { acServer } from "@/lib/acServer";

// Proxies the hosting panel's public live feed so the browser only talks to teamgondal.com.
// Every viewer polls once a second; one shared copy per second keeps the panel to one request.

export const dynamic = "force-dynamic";

let cached: { at: number; body: string; status: number } | null = null;
let inflight: Promise<{ at: number; body: string; status: number }> | null = null;

async function fetchFeed() {
  try {
    const res = await fetch(`${acServer.panelUrl}/public/live.json`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.includes("json")) return { at: Date.now(), body: '{"error":"unavailable"}', status: 502 };
    return { at: Date.now(), body: await res.text(), status: 200 };
  } catch {
    return { at: Date.now(), body: '{"error":"unreachable"}', status: 502 };
  }
}

export async function GET() {
  if (!cached || Date.now() - cached.at > 900) {
    inflight ??= fetchFeed().finally(() => (inflight = null));
    cached = await inflight;
  }
  return new Response(cached.body, {
    status: cached.status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
