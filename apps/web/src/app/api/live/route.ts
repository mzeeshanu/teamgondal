import { bff } from "@/data/bff";

// The live feed for the browser, read through the BFF so the browser only talks to teamgondal.com.
// The BFF keeps one shared copy per second, so many viewers still make one panel request.

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const res = await fetch(bff.url("/v1/live"), { cache: "no-store", signal: AbortSignal.timeout(5000) });
    return new Response(res.body, {
      status: res.status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  } catch {
    return Response.json({ error: "unreachable" }, { status: 502, headers: { "cache-control": "no-store" } });
  }
}
