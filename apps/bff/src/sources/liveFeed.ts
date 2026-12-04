// The hosting panel's public live feed and track map. Every viewer polls once a second through the
// web app; one shared copy per second keeps the panel to one request.
import { config } from "../config";

type Feed = { at: number; body: string; status: number };
let cached: Feed | null = null;
let inflight: Promise<Feed> | null = null;

async function fetchFeed(): Promise<Feed> {
  try {
    const res = await fetch(`${config.gondal.panelUrl}/public/live.json`, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.includes("json")) return { at: Date.now(), body: '{"error":"unavailable"}', status: 502 };
    return { at: Date.now(), body: await res.text(), status: 200 };
  } catch {
    return { at: Date.now(), body: '{"error":"unreachable"}', status: 502 };
  }
}

export async function liveFeed(): Promise<Feed> {
  if (!cached || Date.now() - cached.at > 900) {
    inflight ??= fetchFeed().finally(() => (inflight = null));
    cached = await inflight;
  }
  return cached;
}

const maps = new Map<string, { at: number; type: string; body: ArrayBuffer }>();

/** The current track's map image. `track` only busts caches when the track changes. */
export async function liveMap(track: string): Promise<{ type: string; body: ArrayBuffer } | null> {
  const hit = maps.get(track);
  if (hit && Date.now() - hit.at < 3_600_000) return hit;
  try {
    const res = await fetch(`${config.gondal.panelUrl}/public/live/map.png?t=${encodeURIComponent(track)}`, {
      signal: AbortSignal.timeout(8000),
    });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return null;
    const entry = { at: Date.now(), type, body: await res.arrayBuffer() };
    if (maps.size > 20) maps.clear();
    maps.set(track, entry);
    return entry;
  } catch {
    return hit ?? null;
  }
}
