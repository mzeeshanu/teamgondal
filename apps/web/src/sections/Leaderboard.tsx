import Link from "next/link";
import type { LeaderboardPage } from "@tg/contracts";
import { LapBoard } from "@/components/LapBoard";
import { SectionPage } from "@/components/SectionPage";

/** Leaderboard on either tab. */
export function Leaderboard({ page }: { page: LeaderboardPage }) {
  const { brand, records, tab } = page;
  const where = tab === "gondal" ? "our" : "their";
  const empty = "rounded-xl border border-dashed border-line p-8 text-muted";
  return (
    <SectionPage
      brand={brand}
      section="leaderboard"
      title="Leader"
      accent="board"
      lede={`All-time fastest clean laps on ${where} server, by track. Laps with a cut don't count.`}
      action={
        <a href={brand.joinUrl} target="_blank" rel="noopener noreferrer" className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:brightness-110">
          Set a lap time
        </a>
      }
    >
      {records === null ? (
        <p className={empty}>The leaderboard can&apos;t be read right now. Check back soon.</p>
      ) : records.length === 0 ? (
        <p className={empty}>
          No laps on the board yet. Be the first:{" "}
          <a href={brand.joinUrl} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
            join the server
          </a>{" "}
          and set a clean lap
          {tab === "gondal" && (
            <>
              , or see what&apos;s on in{" "}
              <Link href="/races" className="text-racing hover:underline">
                Races
              </Link>
            </>
          )}
          .
        </p>
      ) : (
        <LapBoard records={records} />
      )}
    </SectionPage>
  );
}
