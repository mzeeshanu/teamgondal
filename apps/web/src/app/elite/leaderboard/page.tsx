import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Leaderboard } from "@/sections/Leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard · Elite Automotive Club",
  description: "The fastest clean laps on Elite Automotive Club's Assetto Corsa server, by track.",
};

export default async function Page() {
  const page = await bff.page("leaderboard", "elite");
  return <Leaderboard page={page} />;
}
