// Every view model the BFF builds must match the contract the web app reads.
import { describe, expect, it, vi } from "vitest";
import { ClipAdminPage, pageSchemas, parseContentPath, sectionKeys, ShellModel, UploadResult, type PageKey } from "@tg/contracts";

const bundle = {
  brands: [
    { key: "gondal", name: "Team Gondal", short: "Team Gondal", tagline: "Sim racing community", bio: "Bio", description: "Desc", about: "About [us](https://x.test)", avatarUrl: "/crew/tg.jpg", posterClip: "chase", discordInvite: "https://discord.gg/a", ownSite: null, links: [{ platform: "youtube", href: "https://y", label: "YouTube" }, { platform: "myspace", href: "https://m", label: "Old" }] },
    { key: "elite", name: "Elite Automotive Club", short: "Elite", tagline: "Friends", bio: "Bio", description: "Desc", about: "About", avatarUrl: "/crew/e.jpg", posterClip: "neon", discordInvite: "https://discord.gg/b", ownSite: null, links: [] },
  ],
  crew: [{ name: "techyGondal", handle: "@tg", role: "Founder", bio: "b", avatarUrl: "/crew/tg.jpg", initials: "TG", links: [] }],
  servers: [{ invite: "https://discord.gg/a", fallbackName: "Team Gondal", blurb: "Home", isPrimary: true }],
  videos: [{ youTubeId: "v1", title: "Run", by: "Elite Automotive Club", views: null }],
  heroClips: [{ name: "neon", credit: "Elite Automotive Club", title: "Code Red", youTubeId: "v1" }, { name: "chase", credit: "techyGondal", title: "Chase", youTubeId: "v2" }, { name: "drift", credit: "techyGondal", title: "Drift", youTubeId: "v3", hidden: true }],
  games: [{ name: "Assetto Corsa", detail: "Traffic" }],
  ticker: ["Spa"],
  mods: [{ folder: "monal", by: null, url: "https://m" }],
  settings: { "featuredPlaylist.id": "PL1", "featuredPlaylist.title": "Convoy", "ticker.elite": "Car meets|Convoy" },
};
const stats = { records: [{ track: "Spa", records: [{ name: "A", car: "x", ms: 136318, at: "2026-01-01" }] }], drivers: [{ name: "A", nation: null, firstSeen: "", lastSeen: "", sessions: 1, driving: 3600, km: 10, laps: 5, topSpeed: 200, favCar: "x" }] };
const race = { id: "r1", name: "Traffic", running: true, track: "monal", layout: "", trackName: "Monal", cars: "Karts", sessions: ["Practice"], timeOfDay: "", weather: "", slots: "18", schedule: { days: ["MO"], time: "20:00" }, otherSchedule: false };

vi.mock("../src/sources/api", () => ({
  content: async () => bundle,
  setHiddenClips: vi.fn(async () => {}),
  events: async () => [{ id: "e1", title: "Race night", description: null, game: "AC", track: "Spa", carClass: null, startsAt: new Date(Date.now() + 864e5).toISOString(), serverInfo: null }],
  roster: async () => [{ id: "d1", displayName: "A", raceNumber: 7, country: null }],
}));
vi.mock("../src/sources/acServer", () => ({ gondalStatus: async () => ({ players: 3, maxPlayers: 18, track: "Monal", session: "Practice", minutesLeft: null }) }));
vi.mock("../src/sources/gondalRaces", () => ({
  publicRaces: async () => [{ ...race, detail: { cars: [{ id: "legion_rental_kart_outdoor", name: "Kart" }], track: "monal", layout: "" } }],
  publicStats: async () => stats,
  clearRaceCaches: () => {},
}));
vi.mock("../src/sources/discord", () => ({ inviteServer: async () => ({ name: "Team Gondal", icon: null }) }));
vi.mock("../src/sources/elitePanel", () => ({
  eliteLive: async () => ({ status: { players: 2, maxPlayers: 20, track: "gt_dragon-garden", cars: ["c1"], session: "Practice", minutesLeft: 30, passwordProtected: false, links: {}, drivers: [] }, trackName: "Dragon Trail", drivers: [{ name: "B", car: "Car One" }], content: [{ id: "c1", name: "Car One", type: "Car" }, { id: "gt_dragon", name: "Dragon Trail", type: "Track" }] }),
  eliteStatus: async () => ({ links: { c1: "https://dl/c1.zip" } }),
  eliteStats: async () => stats,
  eliteRaces: async () => [{ ...race, running: false, carList: [{ id: "c1", name: "Car One" }] }],
  humanizeFolder: (s: string) => s,
}));
const uploadContentMock = vi.fn(async () => {});
const waitForContentMock = vi.fn(async () => true);
vi.mock("../src/sources/acPanel", async (orig) => ({
  ...(await orig<typeof import("../src/sources/acPanel")>()),
  panelConfigured: () => true,
  uploadContent: uploadContentMock,
  waitForContent: waitForContentMock,
}));

const { buildPage } = await import("../src/views/pages");
const { shell } = await import("../src/views/shell");
const { createApp } = await import("../src/app");

describe("view models", () => {
  for (const page of Object.keys(pageSchemas) as PageKey[]) {
    for (const tab of ["gondal", "elite"] as const) {
      it(`${page} on ${tab} matches the contract`, async () => {
        const vm = await buildPage(page, tab);
        expect(() => pageSchemas[page].parse(vm)).not.toThrow();
        expect(vm.tab).toBe(tab);
      });
    }
  }

  it("shell matches the contract, with every section in menu order", async () => {
    const vm = ShellModel.parse(await shell("https://teamgondal.test"));
    expect(vm.tabs.gondal.sections.map((s) => s.key)).toEqual(sectionKeys);
    expect(vm.tabs.elite.sections[0].href).toBe("/elite/live");
    expect(vm.tabs.gondal.sections.find((s) => s.key === "leaderboard")?.figure).toBe("2:16.318");
    expect(vm.tabs.elite.raceControl.enabled).toBe(false);
    expect(vm.tabs.gondal.clips.map((c) => c.name)).toEqual(["chase"]); // each tab its own footage
    expect(vm.tabs.elite.clips.map((c) => c.name)).toEqual(["neon"]);
    expect(vm.site.socials.map((s) => s.platform)).toEqual(["youtube"]); // unknown platforms dropped
  });

  it("resolves mod downloads: Elite's server link first", async () => {
    const vm = await buildPage("races", "elite");
    expect(vm.modes?.[0].content.find((c) => c.id === "c1")?.source).toEqual({ kind: "mod", by: null, url: "https://dl/c1.zip" });
  });

  it("our home only uses our clips", async () => {
    const vm = await buildPage("hub", "gondal");
    expect(vm.clips.map((c) => c.name)).toEqual(["chase"]);
  });

  it("Elite home only uses Elite's clips", async () => {
    const vm = await buildPage("hub", "elite");
    expect(vm.clips.map((c) => c.name)).toEqual(["neon"]);
    expect(vm.ticker).toEqual(["Monal", "Car meets", "Convoy"]);
  });
});

describe("routes", () => {
  const app = createApp({ log: false });

  it("answers health", async () => expect((await app.request("/health")).status).toBe(200));
  it("refuses unknown pages and tabs", async () => {
    expect((await app.request("/v1/pages/nope?tab=gondal")).status).toBe(404);
    expect((await app.request("/v1/pages/hub?tab=nope")).status).toBe(404);
  });
  it("serves a page", async () => {
    const res = await app.request("/v1/pages/leaderboard?tab=elite");
    expect(res.status).toBe(200);
    expect((await res.json()).tab).toBe("elite");
  });
  it("lists every clip for the admin console, switched-off ones included", async () => {
    const vm = ClipAdminPage.parse(await (await app.request("/v1/admin/clips")).json());
    expect(vm.tabs.find((t) => t.tab === "gondal")?.clips.map((c) => [c.name, c.hidden])).toEqual([["chase", false], ["drift", true]]);
    expect(vm.tabs.find((t) => t.tab === "elite")?.clips.map((c) => c.name)).toEqual(["neon"]);
  });
  it("saves the switched-off clips", async () => {
    const res = await app.request("/v1/admin/clips", { method: "POST", body: JSON.stringify({ hidden: ["drift"] }), headers: { "content-type": "application/json" } });
    expect(await res.json()).toMatchObject({ ok: true });
    const bad = await app.request("/v1/admin/clips", { method: "POST", body: JSON.stringify({ hidden: "drift" }), headers: { "content-type": "application/json" } });
    expect(bad.status).toBe(400);
  });
  it("refuses an incomplete race control request", async () => {
    const res = await app.request("/v1/race-control/start", { method: "POST", body: "{}", headers: { "content-type": "application/json" } });
    expect(res.status).toBe(400);
  });
  it("validates car and track content paths against server-file filters", () => {
    expect(parseContentPath("my_car\\data.acd", "cars")).toEqual({ folder: "my_car", rel: "data.acd", normalized: "my_car/data.acd" });
    expect(parseContentPath("my_car/model.kn5", "cars")).toBeNull();
    expect(parseContentPath("../evil/data.acd", "cars")).toBeNull();
    expect(parseContentPath("slc/ui/ui_track.json", "tracks")).toEqual({ folder: "slc", rel: "ui/ui_track.json", normalized: "slc/ui/ui_track.json" });
    expect(parseContentPath("slc/layout_a/data/surfaces.ini", "tracks")).toEqual({ folder: "slc", rel: "layout_a/data/surfaces.ini", normalized: "slc/layout_a/data/surfaces.ini" });
    expect(parseContentPath("slc/slc.kn5", "tracks")).toBeNull();
  });
  it("uploads filtered track files through /v1/race-control/upload", async () => {
    uploadContentMock.mockClear();
    waitForContentMock.mockClear();
    const form = new FormData();
    form.append("kind", "tracks");
    form.append("path", "slc/models.ini");
    form.append("file", new File(["[MODEL_0]"], "models.ini"));
    form.append("path", "slc/huge.kn5");
    form.append("file", new File(["ignored"], "huge.kn5"));
    const res = await app.request("/v1/race-control/upload", { method: "POST", body: form });
    expect(res.status).toBe(200);
    const body = UploadResult.parse(await res.json());
    expect(body).toMatchObject({ ok: true, kind: "tracks", folders: ["slc"], ready: true, fileCount: 1 });
    expect(uploadContentMock).toHaveBeenCalledTimes(1);
    expect(waitForContentMock).toHaveBeenCalledWith("tracks", ["slc"]);
  });
  it("refuses uploads with no valid server files or bad kind", async () => {
    const badKind = new FormData();
    badKind.append("kind", "other");
    expect((await app.request("/v1/race-control/upload", { method: "POST", body: badKind })).status).toBe(400);

    const onlyModels = new FormData();
    onlyModels.append("kind", "cars");
    onlyModels.append("path", "my_car/car.kn5");
    onlyModels.append("file", new File(["nope"], "car.kn5"));
    const res = await app.request("/v1/race-control/upload", { method: "POST", body: onlyModels });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false });
  });
});
