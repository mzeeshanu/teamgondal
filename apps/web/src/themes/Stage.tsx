"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { usePrefs } from "./prefs";

/**
 * Holds the page. Keyed by path, so in the game frame each page slides in fresh over the world
 * (the other frames don't animate it).
 */
export function Stage({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div key={path} className="stage">
      {children}
    </div>
  );
}

const STARTED = "tg-started";

/** Settings › Start on: a visit that lands on our home goes to Elite's instead, once per visit. */
export function StartOn() {
  const path = usePathname();
  const router = useRouter();
  const { start } = usePrefs();
  useEffect(() => {
    try {
      if (sessionStorage.getItem(STARTED)) return;
      sessionStorage.setItem(STARTED, "1");
    } catch {
      return;
    }
    if (start === "elite" && path === "/") router.replace("/elite");
    // Only the landing page counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
