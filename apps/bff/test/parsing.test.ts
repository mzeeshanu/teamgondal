import { describe, expect, it } from "vitest";
import { contentItems, contentSource } from "../src/sources/acContent";
import { lapTime, parseStats } from "../src/sources/panelStats";

describe("panel stats", () => {
  it("reads the stats JSON and sorts drivers by time driven", () => {
    const json = {
      laps: [{ track: "Spa", records: [{ name: "A", car: "x", ms: 136318, at: "" }] }, { track: "Empty", records: [] }],
      drivers: [
        { name: "Slow", driving: 10 },
        { name: "Keen", driving: 900 },
      ],
    };
    const stats = parseStats(`<script type="application/json" id="stats-data">${JSON.stringify(json)}</script>`);
    expect(stats.records.map((r) => r.track)).toEqual(["Spa"]);
    expect(stats.drivers.map((d) => d.name)).toEqual(["Keen", "Slow"]);
  });

  it("gives nothing for a page without stats", () => expect(parseStats("<html></html>")).toEqual({ records: [], drivers: [] }));

  it("formats lap times", () => {
    expect(lapTime(136318)).toBe("2:16.318");
    expect(lapTime(59001)).toBe("0:59.001");
  });
});

describe("content sources", () => {
  const mods = { monal: { by: null, url: "https://example.com/monal" } };

  it("knows Kunos content", () => {
    expect(contentSource("ks_nordschleife", mods)).toEqual({ kind: "kunos" });
    expect(contentSource("spa", mods)).toEqual({ kind: "kunos" });
  });

  it("prefers the server's own link, then our list", () => {
    expect(contentSource("monal", mods)).toEqual({ kind: "mod", by: null, url: "https://example.com/monal" });
    expect(contentSource("monal", mods, { monal: "https://server/monal.zip" })).toMatchObject({ url: "https://server/monal.zip" });
    expect(contentSource("unknown_mod", mods)).toEqual({ kind: "mod", by: null, url: null });
  });

  it("lists cars then the track, each once", () => {
    const items = contentItems([{ id: "a", name: "A" }, { id: "a", name: "A" }], { id: "spa", name: "Spa" }, mods);
    expect(items.map((i) => `${i.type}:${i.id}`)).toEqual(["Car:a", "Track:spa"]);
  });
});
