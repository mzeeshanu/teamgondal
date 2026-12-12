import { Hono } from "hono";
import { logger } from "hono/logger";
import { ContentKind, HiddenClipsRequest, isTab, RaceRef, ScheduleRequest, SetupRequest } from "@tg/contracts";
import { config } from "./config";
import { content, setHiddenClips } from "./sources/api";
import { liveFeed, liveMap } from "./sources/liveFeed";
import { buildPage, isPageKey } from "./views/pages";
import { clipAdmin } from "./views/brands";
import { actions, raceControlPage } from "./views/raceControl";
import { shell } from "./views/shell";

/**
 * Routes. Only /v1/live* is ever reached from the browser (the web app forwards it); everything else
 * is called by the web app's server over the private network.
 */
export function createApp({ siteUrl = process.env.SITE_URL ?? "https://teamgondal.com", log = true } = {}) {
  const app = new Hono();
  if (log) app.use("*", logger());

  app.get("/health", (c) => c.json({ name: "Team Gondal BFF", status: "ok" }));

  app.get("/v1/shell", async (c) => c.json(await shell(siteUrl)));

  app.get("/v1/pages/:page", async (c) => {
    const page = c.req.param("page");
    const tab = c.req.query("tab") ?? "gondal";
    if (!isPageKey(page) || !isTab(tab)) return c.json({ error: "Unknown page or tab." }, 404);
    return c.json(await buildPage(page, tab));
  });

  app.get("/v1/live", async () => {
    const feed = await liveFeed();
    return new Response(feed.body, {
      status: feed.status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  });

  app.get("/v1/live/map", async (c) => {
    const track = c.req.query("t") ?? "";
    if (!/^[\w./-]{0,120}$/.test(track)) return c.text("Bad track", 400);
    const map = await liveMap(track);
    if (!map) return c.text("Map unavailable", 502);
    return new Response(map.body, {
      headers: { "content-type": map.type, "cache-control": "public, max-age=3600, stale-while-revalidate=86400" },
    });
  });

  // Race control. Reached only from the web app's server actions.
  app.get("/v1/race-control", async (c) => {
    const from = c.req.query("from");
    return c.json(await raceControlPage(from && /^[0-9a-f-]{36}$/.test(from) ? from : undefined));
  });

  const body = async <T>(c: { req: { json: () => Promise<unknown> } }, schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false } }) => {
    const parsed = schema.safeParse(await c.req.json().catch(() => null));
    return parsed.success ? parsed.data : null;
  };
  const bad = { ok: false, message: "That request was not complete." };

  // Admin console: which clips play behind each tab. Reached only from the web app's server actions.
  app.get("/v1/admin/clips", async (c) => c.json(clipAdmin(await content(), Boolean(config.adminKey))));
  app.post("/v1/admin/clips", async (c) => {
    const r = await body(c, HiddenClipsRequest);
    if (!r) return c.json(bad, 400);
    try {
      await setHiddenClips(r.hidden);
      const n = r.hidden.length;
      return c.json({ ok: true, message: n ? `Saved. ${n} clip${n === 1 ? " is" : "s are"} switched off.` : "Saved. Every clip is on." });
    } catch (err) {
      return c.json({ ok: false, message: err instanceof Error ? err.message : "Could not save the clips." });
    }
  });

  app.post("/v1/race-control/start", async (c) => {
    const r = await body(c, RaceRef);
    return r ? c.json(await actions.start(r.id, r.name)) : c.json(bad, 400);
  });
  app.post("/v1/race-control/back-to-schedule", async (c) => c.json(await actions.backToSchedule()));
  app.post("/v1/race-control/schedule", async (c) => {
    const r = await body(c, ScheduleRequest);
    return r ? c.json(await actions.schedule(r.id, r.name, r.days, r.time)) : c.json(bad, 400);
  });
  app.post("/v1/race-control/unschedule", async (c) => {
    const r = await body(c, RaceRef);
    return r ? c.json(await actions.unschedule(r.id, r.name)) : c.json(bad, 400);
  });
  app.post("/v1/race-control/setup", async (c) => {
    const r = await body(c, SetupRequest);
    return r ? c.json(await actions.setup(r.setup, r.start)) : c.json({ ok: false, message: "Check the race name, cars and session lengths." }, 400);
  });

  app.post("/v1/race-control/upload", async (c) => {
    const form = await c.req.formData().catch(() => null);
    if (!form) return c.json({ ok: false, message: "Expected a multipart upload." }, 400);
    const kind = ContentKind.safeParse(form.get("kind"));
    if (!kind.success) return c.json({ ok: false, message: "Choose whether you are uploading cars or tracks." }, 400);
    const paths = form.getAll("path").map(String);
    const files = form.getAll("file");
    if (paths.length === 0 || paths.length !== files.length || files.some((f) => !(f instanceof File))) {
      return c.json({ ok: false, message: "Upload payload was incomplete." }, 400);
    }
    const wait = form.get("wait") !== "0";
    const entries = paths.map((p, i) => ({ path: p, file: files[i] as File }));
    const result = await actions.upload(kind.data, entries, wait);
    return c.json(result, result.ok ? 200 : 400);
  });

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "The BFF could not build that.", detail: err.message }, 500);
  });

  return app;
}
