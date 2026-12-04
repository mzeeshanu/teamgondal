// Stale-while-revalidate in memory. A fresh value is returned as is; a stale one is returned at once
// while it refreshes in the background; with no value the call waits. Errors keep the last good value.
// One request at a time per key, however many callers.

type Entry<T> = { value?: T; at: number; inflight?: Promise<T> };

export type Cached<A extends unknown[], T> = ((...args: A) => Promise<T>) & { clear: () => void };

export function swr<A extends unknown[], T>(
  ttlMs: number,
  load: (...args: A) => Promise<T>,
  { maxStaleMs = ttlMs * 20, key = (...args: A) => JSON.stringify(args) }: { maxStaleMs?: number; key?: (...args: A) => string } = {},
): Cached<A, T> {
  const entries = new Map<string, Entry<T>>();

  const refresh = (k: string, e: Entry<T>, args: A) => {
    e.inflight ??= load(...args)
      .then((value) => {
        e.value = value;
        e.at = Date.now();
        return value;
      })
      .finally(() => {
        e.inflight = undefined;
      });
    return e.inflight;
  };

  const get = async (...args: A) => {
    const k = key(...args);
    let e = entries.get(k);
    if (!e) entries.set(k, (e = { at: 0 }));
    const age = Date.now() - e.at;
    if (e.value !== undefined && age < ttlMs) return e.value;
    if (e.value !== undefined && age < maxStaleMs) {
      refresh(k, e, args).catch(() => {});
      return e.value;
    }
    return refresh(k, e, args);
  };

  return Object.assign(get, { clear: () => entries.clear() });
}

/** Runs a read, giving null instead of throwing: pages show a friendly state for missing data. */
export async function orNull<T>(p: Promise<T> | (() => Promise<T>)): Promise<T | null> {
  try {
    return await (typeof p === "function" ? p() : p);
  } catch {
    return null;
  }
}
