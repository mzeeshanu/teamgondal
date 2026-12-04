import { afterEach, describe, expect, it, vi } from "vitest";
import { orNull, swr } from "../src/lib/cache";

afterEach(() => vi.useRealTimers());

describe("swr", () => {
  it("loads once while fresh and shares one request", async () => {
    const load = vi.fn(async () => 1);
    const get = swr(1000, load);
    expect(await Promise.all([get(), get(), get()])).toEqual([1, 1, 1]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("serves the stale value while refreshing in the background", async () => {
    vi.useFakeTimers();
    let n = 0;
    const get = swr(1000, async () => ++n);
    expect(await get()).toBe(1);
    vi.advanceTimersByTime(1500);
    expect(await get()).toBe(1); // stale, refresh started
    await vi.waitFor(async () => expect(await get()).toBe(2));
  });

  it("keeps the last good value when a refresh fails", async () => {
    vi.useFakeTimers();
    let fail = false;
    const get = swr(1000, async () => {
      if (fail) throw new Error("down");
      return "good";
    });
    expect(await get()).toBe("good");
    fail = true;
    vi.advanceTimersByTime(1500);
    expect(await get()).toBe("good");
  });

  it("keys entries by arguments and can be cleared", async () => {
    const load = vi.fn(async (id: string) => id.toUpperCase());
    const get = swr(1000, load);
    expect(await get("a")).toBe("A");
    expect(await get("b")).toBe("B");
    get.clear();
    await get("a");
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("orNull turns errors into null", async () => {
    expect(await orNull(Promise.reject(new Error("x")))).toBeNull();
    expect(await orNull(async () => 5)).toBe(5);
  });
});
