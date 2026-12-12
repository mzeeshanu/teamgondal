"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { Catalog, ContentKind, UploadResult } from "@tg/contracts";
import { formatBytes, scanContent, type ScannedPackage } from "./contentScanner";

type ItemStatus =
  | { state: "queued" }
  | { state: "uploading"; detail: string }
  | { state: "done"; message: string; ready: boolean }
  | { state: "error"; message: string };

const MAX_BATCH_BYTES = 35 * 1024 * 1024;
const MAX_BATCH_FILES = 250;

export function ContentUploader({ catalog }: { catalog: Catalog }) {
  const router = useRouter();
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<ContentKind | "auto">("auto");
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [packages, setPackages] = useState<ScannedPackage[]>([]);
  const [statuses, setStatuses] = useState<Record<string, ItemStatus>>({});
  const [warnings, setWarnings] = useState<string[]>([]);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogTab, setCatalogTab] = useState<ContentKind>("tracks");

  const installedTracks = useMemo(() => new Set(catalog.tracks.map((t) => t.track)), [catalog.tracks]);
  const installedCars = useMemo(() => new Set(catalog.cars.map((c) => c.id)), [catalog.cars]);

  async function handleInput(input: FileList | File[] | DataTransfer) {
    setScanning(true);
    setWarnings([]);
    try {
      const report = await scanContent(input, mode);
      setWarnings(report.warnings);
      if (report.packages.length > 0) {
        setPackages((prev) => {
          const map = new Map(prev.map((p) => [p.id, p]));
          for (const pkg of report.packages) map.set(pkg.id, pkg);
          return [...map.values()];
        });
        setStatuses((prev) => {
          const next = { ...prev };
          for (const pkg of report.packages) next[pkg.id] = { state: "queued" };
          return next;
        });
      }
    } catch (err) {
      setWarnings([err instanceof Error ? err.message : "Could not read those files."]);
    } finally {
      setScanning(false);
      if (folderInputRef.current) folderInputRef.current.value = "";
      if (zipInputRef.current) zipInputRef.current.value = "";
    }
  }

  async function uploadAll() {
    const queue = packages.filter((p) => statuses[p.id]?.state !== "done");
    if (queue.length === 0) return;
    setUploading(true);
    let anySucceeded = false;

    for (const pkg of queue) {
      setStatuses((prev) => ({
        ...prev,
        [pkg.id]: { state: "uploading", detail: "Reading server files…" },
      }));
      try {
        // Split large packages into safe multipart batches.
        const batches: typeof pkg.files[] = [];
        let current: typeof pkg.files = [];
        let bytes = 0;
        for (const f of pkg.files) {
          if (current.length > 0 && (bytes + f.size > MAX_BATCH_BYTES || current.length >= MAX_BATCH_FILES)) {
            batches.push(current);
            current = [];
            bytes = 0;
          }
          current.push(f);
          bytes += f.size;
        }
        if (current.length > 0) batches.push(current);

        let lastResult: UploadResult | null = null;
        for (let b = 0; b < batches.length; b++) {
          const isLast = b === batches.length - 1;
          setStatuses((prev) => ({
            ...prev,
            [pkg.id]: {
              state: "uploading",
              detail:
                batches.length > 1
                  ? `Uploading part ${b + 1} of ${batches.length}${isLast ? " & waiting for panel…" : "…"}`
                  : "Uploading to server & waiting for panel…",
            },
          }));

          const form = new FormData();
          form.append("kind", pkg.kind);
          form.append("wait", isLast ? "1" : "0");
          for (const item of batches[b]) {
            const file = await item.getFile();
            form.append("path", item.path);
            form.append("file", file, file.name);
          }

          const res = await fetch("/api/race-control/upload", { method: "POST", body: form });
          const result = (await res.json().catch(() => null)) as UploadResult | null;
          if (!res.ok || !result?.ok) {
            throw new Error(result?.message ?? `Upload failed (${res.status}).`);
          }
          lastResult = result;
        }

        anySucceeded = true;
        setStatuses((prev) => ({
          ...prev,
          [pkg.id]: {
            state: "done",
            ready: Boolean(lastResult?.ready),
            message: lastResult?.message ?? `Uploaded ${pkg.folder}.`,
          },
        }));
      } catch (err) {
        setStatuses((prev) => ({
          ...prev,
          [pkg.id]: {
            state: "error",
            message: err instanceof Error ? err.message : "Upload failed.",
          },
        }));
      }
    }

    setUploading(false);
    if (anySucceeded) router.refresh();
  }

  function removePkg(id: string) {
    setPackages((prev) => prev.filter((p) => p.id !== id));
    setStatuses((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  const uploadedTracks = packages.filter((p) => p.kind === "tracks" && statuses[p.id]?.state === "done").map((p) => p.folder);
  const uploadedCars = packages.filter((p) => p.kind === "cars" && statuses[p.id]?.state === "done").map((p) => p.folder);
  const pendingCount = packages.filter((p) => statuses[p.id]?.state !== "done").length;

  const setupHref = useMemo(() => {
    const params = new URLSearchParams({ tab: "setup" });
    if (uploadedTracks[0]) params.set("track", uploadedTracks[0]);
    if (uploadedCars.length > 0) params.set("cars", uploadedCars.join(","));
    return `/race-control?${params.toString()}`;
  }, [uploadedTracks, uploadedCars]);

  const query = catalogSearch.trim().toLowerCase();
  const filteredTracks = useMemo(
    () => catalog.tracks.filter((t) => !query || t.name.toLowerCase().includes(query) || t.track.toLowerCase().includes(query)),
    [catalog.tracks, query],
  );
  const filteredCars = useMemo(
    () => catalog.cars.filter((c) => !query || c.name.toLowerCase().includes(query) || c.id.toLowerCase().includes(query)),
    [catalog.cars, query],
  );

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-line bg-panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold">Upload tracks &amp; cars</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Drop a folder from <code className="rounded bg-ink px-1.5 py-0.5 text-xs text-cream">assettocorsa\content</code> or a{" "}
              <code className="rounded bg-ink px-1.5 py-0.5 text-xs text-cream">.zip</code> mod archive. Only the server data and UI files are
              uploaded — 3D models, textures and audio are skipped automatically so uploads finish in seconds.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-line bg-ink p-1 text-xs font-bold">
            {(
              [
                { id: "auto", label: "Auto-detect" },
                { id: "tracks", label: "Track" },
                { id: "cars", label: "Car" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`rounded-md px-2.5 py-1 transition ${
                  mode === opt.id ? "bg-racing text-ink" : "text-muted hover:text-cream"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!uploading) void handleInput(e.dataTransfer);
          }}
          className={`mt-5 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            dragging ? "border-racing bg-racing/10" : "border-line bg-ink/60 hover:border-cream/40"
          }`}
        >
          <p className="font-display text-lg font-extrabold">
            {scanning ? "Scanning files…" : "Drag & drop a car or track folder, or a .zip file"}
          </p>
          <p className="mt-1 text-xs text-muted">
            Works with single folders, <code className="text-cream">content/tracks/…</code> packs, or downloaded <code className="text-cream">.zip</code> mods.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={scanning || uploading}
              onClick={() => folderInputRef.current?.click()}
              className="rounded-md bg-racing px-4 py-2 text-sm font-bold text-ink hover:brightness-110 disabled:opacity-60"
            >
              Choose folder
            </button>
            <button
              type="button"
              disabled={scanning || uploading}
              onClick={() => zipInputRef.current?.click()}
              className="rounded-md border border-line px-4 py-2 text-sm font-bold hover:border-cream disabled:opacity-60"
            >
              Choose .zip file
            </button>
          </div>

          <input
            ref={folderInputRef}
            type="file"
            multiple
            webkitdirectory=""
            className="sr-only"
            onChange={(e) => {
              if (e.target.files?.length) void handleInput(e.target.files);
            }}
          />
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip"
            multiple
            className="sr-only"
            onChange={(e) => {
              if (e.target.files?.length) void handleInput(e.target.files);
            }}
          />
        </div>

        {warnings.length > 0 && (
          <ul role="alert" className="mt-4 space-y-1 rounded-lg border border-amber-600/50 bg-amber-950/40 p-4 text-sm text-amber-200">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        )}

        {packages.length > 0 && (
          <div className="mt-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-muted">
                Ready to upload ({packages.length})
              </h3>
              {!uploading && (
                <button
                  type="button"
                  onClick={() => {
                    setPackages([]);
                    setStatuses({});
                  }}
                  className="text-xs text-muted underline hover:text-cream"
                >
                  Clear list
                </button>
              )}
            </div>

            <ul className="divide-y divide-line rounded-xl border border-line bg-ink/70">
              {packages.map((pkg) => {
                const st = statuses[pkg.id] ?? { state: "queued" };
                const exists = pkg.kind === "tracks" ? installedTracks.has(pkg.folder) : installedCars.has(pkg.folder);
                return (
                  <li key={pkg.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-panel px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-racing">
                          {pkg.kind === "tracks" ? "Track" : "Car"}
                        </span>
                        <span className="truncate font-semibold">{pkg.folder}</span>
                        <span className="rounded border border-line px-1.5 py-0.5 text-[11px] text-muted">
                          {exists ? "Already on server · will update" : "New"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {pkg.files.length} server {pkg.files.length === 1 ? "file" : "files"} · {formatBytes(pkg.uploadBytes)}
                        {pkg.skippedCount > 0 && ` (skipped ${pkg.skippedCount} local files · ${formatBytes(pkg.skippedBytes)})`}
                      </p>
                      {st.state === "uploading" && <p className="mt-1 text-xs text-racing">{st.detail}</p>}
                      {st.state === "done" && <p className="mt-1 text-xs text-green-400">{st.message}</p>}
                      {st.state === "error" && <p className="mt-1 text-xs text-red-400">{st.message}</p>}
                    </div>
                    {!uploading && st.state !== "done" && (
                      <button
                        type="button"
                        onClick={() => removePkg(pkg.id)}
                        className="text-xs text-muted underline hover:text-cream"
                      >
                        Remove
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {pendingCount > 0 && (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => void uploadAll()}
                  className="rounded-md bg-racing px-5 py-2 text-sm font-bold text-ink hover:brightness-110 disabled:opacity-60"
                >
                  {uploading ? "Uploading…" : `Upload ${pendingCount} ${pendingCount === 1 ? "item" : "items"} to server`}
                </button>
              )}
              {(uploadedTracks.length > 0 || uploadedCars.length > 0) && !uploading && (
                <Link
                  href={setupHref}
                  className="rounded-md border border-racing bg-racing/15 px-5 py-2 text-sm font-bold text-cream hover:bg-racing hover:text-ink transition"
                >
                  Set up a race with uploaded content →
                </Link>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-line bg-panel p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold">Installed on server</h2>
            <p className="mt-1 text-sm text-muted">
              {catalog.tracks.length} track layouts · {catalog.cars.length} cars currently on AssettoHosting.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-line bg-ink p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setCatalogTab("tracks")}
                className={`rounded-md px-3 py-1 transition ${
                  catalogTab === "tracks" ? "bg-racing text-ink" : "text-muted hover:text-cream"
                }`}
              >
                Tracks ({catalog.tracks.length})
              </button>
              <button
                type="button"
                onClick={() => setCatalogTab("cars")}
                className={`rounded-md px-3 py-1 transition ${
                  catalogTab === "cars" ? "bg-racing text-ink" : "text-muted hover:text-cream"
                }`}
              >
                Cars ({catalog.cars.length})
              </button>
            </div>
            <input
              type="search"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder={`Search ${catalogTab}…`}
              className="rounded-md border border-line bg-ink px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        {catalogTab === "tracks" ? (
          <ul className="mt-4 grid max-h-96 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTracks.map((t) => (
              <li key={`${t.track}|${t.layout}`} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-ink/70 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{t.name}</p>
                  <p className="truncate font-mono text-[11px] text-muted">
                    {t.track}
                    {t.layout ? `/${t.layout}` : ""} · {Math.min(t.slots, catalog.maxClients)} slots
                  </p>
                </div>
                <Link
                  href={`/race-control?tab=setup&track=${encodeURIComponent(t.track)}${t.layout ? `&layout=${encodeURIComponent(t.layout)}` : ""}`}
                  className="shrink-0 text-xs font-bold text-racing hover:underline"
                >
                  Race →
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-4 grid max-h-96 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCars.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-ink/70 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{c.name}</p>
                  <p className="truncate font-mono text-[11px] text-muted">{c.id}</p>
                </div>
                <Link
                  href={`/race-control?tab=setup&cars=${encodeURIComponent(c.id)}`}
                  className="shrink-0 text-xs font-bold text-racing hover:underline"
                >
                  Race →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
