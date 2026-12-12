// Client-side scanner for Assetto Corsa car and track folders or .zip archives.
// Filters files to only what acServer/AssettoHosting needs (data & UI metadata, never .kn5 models)
// and reads .zip central directories lazily so multi-gigabyte mod zips never load into memory.
import { parseContentPath, type ContentKind } from "@tg/contracts";

export type ScannedFile = {
  /** Normalized `<folder>/<rel>` path sent to AssettoHosting. */
  path: string;
  size: number;
  getFile: () => Promise<File>;
};

export type ScannedPackage = {
  id: string;
  kind: ContentKind;
  folder: string;
  files: ScannedFile[];
  uploadBytes: number;
  skippedCount: number;
  skippedBytes: number;
};

export type ScanReport = {
  packages: ScannedPackage[];
  warnings: string[];
};

type RawEntry = {
  relPath: string;
  size: number;
  getFile: () => Promise<File>;
  /** Fallback folder name when files sit directly at the root of a .zip archive. */
  zipStem?: string;
};

const CAR_SIGNAL = /^(data\.acd|tyres\.ini|ui\/ui_car\.json|skins\/[^/]+\/ui_skin\.json)$/i;
const TRACK_SIGNAL = /^(models[^/]*\.ini|ui\/ui_track\.json|([^/]+\/)?data\/(surfaces|drs_zones)\.ini|([^/]+\/)?map\.png)$/i;

/** Reads a ZIP file's central directory using Blob.slice() and returns lazy extractors. */
async function readZipEntries(zipFile: File): Promise<RawEntry[]> {
  const size = zipFile.size;
  const tailLen = Math.min(size, 65557);
  const tailBuf = await zipFile.slice(size - tailLen, size).arrayBuffer();
  const tail = new DataView(tailBuf);

  // Locate End of Central Directory signature (0x06054b50) scanning backwards.
  let eocdPos = -1;
  for (let i = tailLen - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos < 0) throw new Error(`${zipFile.name}: not a valid .zip archive.`);

  const totalEntries = tail.getUint16(eocdPos + 10, true);
  const cdSize = tail.getUint32(eocdPos + 12, true);
  const cdOffset = tail.getUint32(eocdPos + 16, true);
  if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    throw new Error(`${zipFile.name}: ZIP64 archives over 4 GB aren't supported — unzip it and choose the folder instead.`);
  }

  const cdBuf = await zipFile.slice(cdOffset, cdOffset + cdSize).arrayBuffer();
  const cd = new DataView(cdBuf);
  const decoder = new TextDecoder("utf-8");
  const stem = zipFile.name.replace(/\.zip$/i, "").trim();
  const entries: RawEntry[] = [];

  let pos = 0;
  for (let i = 0; i < totalEntries && pos + 46 <= cd.byteLength; i++) {
    if (cd.getUint32(pos, true) !== 0x02014b50) break;
    const flags = cd.getUint16(pos + 8, true);
    const method = cd.getUint16(pos + 10, true);
    const compSize = cd.getUint32(pos + 20, true);
    const uncompSize = cd.getUint32(pos + 24, true);
    const nameLen = cd.getUint16(pos + 28, true);
    const extraLen = cd.getUint16(pos + 30, true);
    const commentLen = cd.getUint16(pos + 32, true);
    const localHeaderOffset = cd.getUint32(pos + 42, true);
    const name = decoder.decode(new Uint8Array(cdBuf, pos + 46, nameLen));
    pos += 46 + nameLen + extraLen + commentLen;

    if (name.endsWith("/") || name.startsWith("__MACOSX/")) continue;
    const encrypted = (flags & 1) !== 0;

    entries.push({
      relPath: name,
      size: uncompSize,
      zipStem: stem,
      getFile: async () => {
        if (encrypted) throw new Error(`${zipFile.name}: password-protected zips are not supported.`);
        if (method !== 0 && method !== 8) {
          throw new Error(`${zipFile.name}: unsupported zip compression method (${method}). Unzip and choose the folder instead.`);
        }
        const lhBuf = await zipFile.slice(localHeaderOffset, localHeaderOffset + 30).arrayBuffer();
        const lh = new DataView(lhBuf);
        if (lh.getUint32(0, true) !== 0x04034b50) throw new Error(`${zipFile.name}: corrupt zip entry ${name}.`);
        const lhNameLen = lh.getUint16(26, true);
        const lhExtraLen = lh.getUint16(28, true);
        const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        const compressed = zipFile.slice(dataStart, dataStart + compSize);
        const base = name.split("/").pop() || "file";
        if (method === 0) return new File([compressed], base);
        const stream = compressed.stream().pipeThrough(new DecompressionStream("deflate-raw"));
        const blob = await new Response(stream).blob();
        return new File([blob], base);
      },
    });
  }

  return entries;
}

/** Walks a FileSystemEntry from drag-and-drop into flat RawEntry items. */
async function readDroppedEntry(entry: FileSystemEntry, prefix = ""): Promise<RawEntry[]> {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject));
    if (!prefix && /\.zip$/i.test(file.name)) return readZipEntries(file);
    return [{ relPath: prefix ? `${prefix}/${file.name}` : file.name, size: file.size, getFile: async () => file }];
  }
  if (entry.isDirectory) {
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const children: FileSystemEntry[] = [];
    while (true) {
      const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
      if (batch.length === 0) break;
      children.push(...batch);
    }
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const nested = await Promise.all(children.map((c) => readDroppedEntry(c, nextPrefix)));
    return nested.flat();
  }
  return [];
}

/** Collects raw entries from either `<input>` files or drag-and-drop DataTransfer. */
export async function collectEntries(input: FileList | File[] | DataTransfer): Promise<{ entries: RawEntry[]; warnings: string[] }> {
  const entries: RawEntry[] = [];
  const warnings: string[] = [];

  if ("items" in input && input.items) {
    const items = Array.from(input.items);
    const fsEntries = items
      .map((item) => (typeof item.webkitGetAsEntry === "function" ? item.webkitGetAsEntry() : null))
      .filter((e): e is FileSystemEntry => e !== null);
    if (fsEntries.length > 0) {
      for (const e of fsEntries) {
        try {
          entries.push(...(await readDroppedEntry(e)));
        } catch (err) {
          warnings.push(err instanceof Error ? err.message : `Could not read ${e.name}.`);
        }
      }
      return { entries, warnings };
    }
  }

  const files = "files" in input ? Array.from(input.files) : Array.from(input);
  for (const file of files) {
    const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || "";
    if (!rel && /\.zip$/i.test(file.name)) {
      try {
        entries.push(...(await readZipEntries(file)));
      } catch (err) {
        warnings.push(err instanceof Error ? err.message : `Could not read ${file.name}.`);
      }
    } else if (!rel && /\.(7z|rar)$/i.test(file.name)) {
      warnings.push(`${file.name}: .7z and .rar archives can't be unpacked in the browser. Extract it first, then choose the folder.`);
    } else {
      entries.push({ relPath: rel || file.name, size: file.size, getFile: async () => file });
    }
  }

  return { entries, warnings };
}

type Bucket = {
  explicitKind: ContentKind | null;
  folder: string;
  entries: { rel: string; raw: RawEntry }[];
};

/**
 * Strips common Assetto Corsa wrapper folders (`assettocorsa/content/cars/<folder>/...`,
 * `content/tracks/<folder>/...`, `cars/<folder>/...`) and groups entries by content folder.
 */
function groupIntoFolders(rawEntries: RawEntry[]): Bucket[] {
  const buckets = new Map<string, Bucket>();

  for (const raw of rawEntries) {
    const clean = raw.relPath.replace(/\\/g, "/").replace(/^\/+/, "");
    const parts = clean.split("/").filter((p) => p && p !== ".");
    if (parts.length === 0) continue;

    let explicitKind: ContentKind | null = null;
    let folder = "";
    let relParts: string[] = [];

    // Look for `cars/<folder>/...` or `tracks/<folder>/...` anywhere in the path.
    const kindIdx = parts.findIndex((p, idx) => (p.toLowerCase() === "cars" || p.toLowerCase() === "tracks") && idx + 2 < parts.length);
    if (kindIdx >= 0) {
      explicitKind = parts[kindIdx].toLowerCase() as ContentKind;
      folder = parts[kindIdx + 1];
      relParts = parts.slice(kindIdx + 2);
    } else if (parts.length >= 2) {
      folder = parts[0];
      relParts = parts.slice(1);
    } else if (raw.zipStem) {
      folder = raw.zipStem;
      relParts = parts;
    } else {
      continue;
    }

    const rel = relParts.join("/");
    const key = `${explicitKind ?? "auto"}:${folder}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { explicitKind, folder, entries: [] };
      buckets.set(key, bucket);
    }
    bucket.entries.push({ rel, raw });
  }

  return [...buckets.values()];
}

function detectKind(bucket: Bucket, forcedKind: ContentKind | "auto"): ContentKind | null {
  if (forcedKind !== "auto") return forcedKind;
  if (bucket.explicitKind) return bucket.explicitKind;
  let carScore = 0;
  let trackScore = 0;
  for (const { rel } of bucket.entries) {
    if (CAR_SIGNAL.test(rel)) carScore += 2;
    if (TRACK_SIGNAL.test(rel)) trackScore += 2;
  }
  if (carScore > trackScore) return "cars";
  if (trackScore > carScore) return "tracks";
  // Fall back to whichever KEEP filter matches more files.
  const carMatches = bucket.entries.filter(({ rel }) => parseContentPath(`${bucket.folder}/${rel}`, "cars")).length;
  const trackMatches = bucket.entries.filter(({ rel }) => parseContentPath(`${bucket.folder}/${rel}`, "tracks")).length;
  if (carMatches > 0 && carMatches >= trackMatches) return "cars";
  if (trackMatches > 0) return "tracks";
  return null;
}

/** Scans dropped/selected files and returns filtered server-ready car & track packages. */
export async function scanContent(
  input: FileList | File[] | DataTransfer,
  forcedKind: ContentKind | "auto" = "auto",
): Promise<ScanReport> {
  const { entries, warnings } = await collectEntries(input);
  let buckets = groupIntoFolders(entries);

  // If a downloaded zip wraps everything in one extra outer folder (e.g. `mod-v1/my_track/models.ini`),
  // unwrap that outer folder automatically when nothing matches at the top level.
  if (buckets.length === 1 && !buckets[0].explicitKind && !detectKind(buckets[0], forcedKind)) {
    const unwrapped = buckets[0].entries
      .filter((e) => e.rel.includes("/"))
      .map((e) => ({ ...e.raw, relPath: e.rel }));
    if (unwrapped.length > 0) {
      const inner = groupIntoFolders(unwrapped);
      if (inner.some((b) => detectKind(b, forcedKind))) buckets = inner;
    }
  }

  const packages: ScannedPackage[] = [];

  for (const bucket of buckets) {
    const kind = detectKind(bucket, forcedKind);
    if (!kind) {
      warnings.push(`${bucket.folder}: no Assetto Corsa car or track server files found inside.`);
      continue;
    }

    const files: ScannedFile[] = [];
    let uploadBytes = 0;
    let skippedCount = 0;
    let skippedBytes = 0;

    for (const { rel, raw } of bucket.entries) {
      const parsed = parseContentPath(`${bucket.folder}/${rel}`, kind);
      if (parsed) {
        files.push({ path: parsed.normalized, size: raw.size, getFile: raw.getFile });
        uploadBytes += raw.size;
      } else {
        skippedCount++;
        skippedBytes += raw.size;
      }
    }

    if (files.length === 0) {
      warnings.push(`${bucket.folder}: skipped (no matching ${kind === "cars" ? "car" : "track"} server files).`);
      continue;
    }

    packages.push({
      id: `${kind}:${bucket.folder}`,
      kind,
      folder: bucket.folder,
      files,
      uploadBytes,
      skippedCount,
      skippedBytes,
    });
  }

  return { packages, warnings };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
