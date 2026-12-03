import type { Metadata } from "next";
import { PageHeading } from "@/components/Headings";
import { LapBoard } from "@/components/LapBoard";
import { elite } from "@/lib/elite";
import { eliteStats } from "@/lib/elitePanel";

export const metadata: Metadata = {
  title: "Leaderboard · Elite Automotive Club",
  description: "The fastest clean laps on Elite Automotive Club's Assetto Corsa server, by track.",
};
export const revalidate = 60;

export default async function EliteLeaderboard() {
  const stats = await eliteStats();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageHeading
        kicker={elite.name}
        title="Leader"
        accent="board"
        lede="All-time fastest clean laps on their server, by track. Laps with a cut don't count."
      >
        <a
          href={elite.server.joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:bg-yellow-300"
        >
          Set a lap time
        </a>
      </PageHeading>
      {stats === null ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">The leaderboard can&apos;t be read right now.</p>
      ) : stats.records.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">No laps on the board yet.</p>
      ) : (
        <LapBoard records={stats.records} />
      )}
    </div>
  );
}
