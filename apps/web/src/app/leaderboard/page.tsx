import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Leaderboard } from "@/sections/Leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "The fastest clean laps on the Team Gondal Assetto Corsa server, by track, and who has driven the most.",
};

export default async function Page() {
  const page = await bff.page("leaderboard", "gondal");
  return <Leaderboard page={page} />;
}
