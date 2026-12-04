import type { Metadata } from "next";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";
import { Leaderboard } from "@/sections/Leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard · Elite Automotive Club",
  description: "The fastest clean laps on Elite Automotive Club's Assetto Corsa server, by track.",
};
export const revalidate = 60;

export default async function Page() {
  const page = await bff.page("leaderboard", "elite");
  return page ? <Leaderboard page={page} /> : <Unavailable />;
}
