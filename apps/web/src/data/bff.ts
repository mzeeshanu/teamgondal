// The web app's only data source: the BFF, over the private network. Server-side only.
// Pages get view models (types from @tg/contracts) and render them; they never call the API,
// the server panels or Discord themselves.
import type { ActionResult, PageKey, PageModel, RaceControlPage, ShellModel, Tab } from "@tg/contracts";

const base = (process.env.BFF_URL ?? "http://localhost:4100").replace(/\/$/, "");

// The BFF isn't reachable while the site is built, so pages render a placeholder then and refresh
// on their first request. At runtime a failed read throws instead: Next keeps serving the last good
// page, and a page with nothing cached shows the error screen.
const building = process.env.NEXT_PHASE === "phase-production-build";

async function get<T>(path: string, revalidate: number | false): Promise<T | null> {
  try {
    const res = await fetch(`${base}${path}`, {
      ...(revalidate === false ? { cache: "no-store" as const } : { next: { revalidate } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json()) as T;
  } catch (err) {
    if (building) return null;
    throw new Error(`Could not read ${path} from the BFF: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function post(path: string, body?: unknown): Promise<ActionResult> {
  try {
    const res = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const data = (await res.json().catch(() => null)) as ActionResult | null;
    return data && typeof data.message === "string" ? data : { ok: false, message: `The BFF answered ${res.status}.` };
  } catch {
    return { ok: false, message: "Could not reach the BFF." };
  }
}

export const bff = {
  shell: () => get<ShellModel>("/v1/shell", 30),
  page: <K extends PageKey>(page: K, tab: Tab, revalidate = 60) =>
    get<PageModel<K>>(`/v1/pages/${page}?tab=${tab}`, revalidate),
  raceControl: (from?: string) =>
    get<RaceControlPage>(`/v1/race-control${from ? `?from=${encodeURIComponent(from)}` : ""}`, false),
  action: post,
  /** For the browser-facing live proxies. */
  url: (path: string) => `${base}${path}`,
};
