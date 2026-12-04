// How numbers and times read on the page. Presentation only: the BFF sends raw values.

export function lapTime(ms: number) {
  const m = Math.floor(ms / 60000);
  const s = ((ms % 60000) / 1000).toFixed(3).padStart(6, "0");
  return `${m}:${s}`;
}

/** Seconds as "1.4 h" or "35 min". */
export const hours = (s: number) => (s >= 3600 ? `${(s / 3600).toFixed(1)} h` : `${Math.round(s / 60)} min`);

/** Minutes left in a session. */
export const minutesLeft = (m: number | null) => (m === null ? "—" : m > 120 ? `${Math.round(m / 60)} h` : `${m} min`);

export const shortDay = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** A start time in the schedule's zone: "Fri 8:00 PM", or "Friday 8:00 PM" when long. */
export const startTime = (iso: string, zone: string, long = false) =>
  new Date(iso).toLocaleString("en-US", { timeZone: zone, weekday: long ? "long" : "short", hour: "numeric", minute: "2-digit" });

/** "America/Denver" as "Denver". */
export const zoneName = (zone: string) => zone.split("/").pop()?.replace(/_/g, " ") ?? zone;
