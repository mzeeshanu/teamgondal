import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/Headings";
import { LapBoard } from "@/components/LapBoard";
import { acServer } from "@/lib/acServer";
import { publicStats } from "@/lib/races";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "The fastest clean laps on the Team Gondal Assetto Corsa server, by track, and who has driven the most.",
};
export const revalidate = 60;

export default async function LeaderboardPage() {
  const stats = await publicStats();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageHeading
        kicker="Assetto Corsa server"
        title="Leader"
        accent="board"
        lede="All-time fastest clean laps on our server, by track. Laps with a cut don't count."
      >
        <a
          href={acServer.joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:bg-yellow-300"
        >
          Set a lap time
        </a>
      </PageHeading>

      {stats === null ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">The leaderboard is offline right now. Check back soon.</p>
      ) : (
        <>
          {stats.records.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-8 text-muted">
              No laps on the board yet. Be the first:{" "}
              <a href={acServer.joinUrl} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
                join the server
              </a>{" "}
              and set a clean lap, or see what&apos;s on in{" "}
              <Link href="/races" className="text-racing hover:underline">
                Races
              </Link>
              .
            </p>
          ) : (
            <LapBoard records={stats.records} />
          )}
        </>
      )}
    </div>
  );
}
