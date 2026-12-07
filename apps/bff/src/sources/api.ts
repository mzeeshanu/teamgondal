// Reads from the .NET API: content, the event calendar and the roster.
import { createApiClient, type ContentBundle } from "@tg/api-client";
import type { RaceEvent, Roster } from "@tg/contracts";
import { config } from "../config";
import { swr } from "../lib/cache";

const api = createApiClient(config.apiUrl, (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000) }));

async function readContent(): Promise<ContentBundle> {
  const { data, error } = await api.GET("/api/content");
  if (error || !data) throw new Error("The API did not return content.");
  return data;
}

/** All editorial content. Kept for a minute; if the API goes away the last copy keeps serving for a day. */
export const content = swr(60_000, readContent, { maxStaleMs: 86_400_000 });

/** Switches off exactly these clips. Clears the content cache so pages show the change on their next render. */
export async function setHiddenClips(names: string[]): Promise<void> {
  if (!config.adminKey) throw new Error("The BFF has no ADMIN_API_KEY, so it can't save content.");
  const { response } = await api.PUT("/api/content/hero-clips/hidden", {
    body: names,
    headers: { "X-Admin-Key": config.adminKey },
  });
  if (response.status === 401) throw new Error("The API refused the BFF's admin key.");
  if (!response.ok) throw new Error(`The API did not save the clips (${response.status}).`);
  content.clear();
}

const str = (v: unknown) => (v == null ? null : String(v));

async function readEvents(): Promise<RaceEvent[]> {
  const { data, error } = await api.GET("/api/events", { params: { query: {} } });
  if (error || !data) throw new Error("The API did not return events.");
  return data.map((e) => ({
    id: String(e.id),
    title: e.title,
    description: str(e.description),
    game: e.game,
    track: e.track,
    carClass: str(e.carClass),
    startsAt: String(e.startsAt),
    serverInfo: str(e.serverInfo),
  }));
}

export const events = swr(60_000, readEvents);

async function readRoster(): Promise<Roster> {
  const { data, error } = await api.GET("/api/drivers");
  if (error || !data) throw new Error("The API did not return drivers.");
  return data.map((d) => ({
    id: String(d.id),
    displayName: d.displayName,
    raceNumber: d.raceNumber == null ? null : Number(d.raceNumber),
    country: str(d.country),
  }));
}

export const roster = swr(60_000, readRoster);
