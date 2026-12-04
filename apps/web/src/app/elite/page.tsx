import type { Metadata } from "next";
import { Ticker } from "@/components/CommunityBlocks";
import { HomeHero } from "@/components/HomeHero";
import { HubTiles, OtherTabStrip } from "@/components/Hub";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";

export const metadata: Metadata = {
  title: "Elite Automotive Club",
  description:
    "Elite Automotive Club: their Assetto Corsa server, leaderboard, race setups and the mods to download, their drivers and videos, and how to join.",
};
// He changes the setup by hand, so render often.
export const revalidate = 15;

export default async function EliteHome() {
  const page = await bff.page("hub", "elite", 15);
  if (!page) return <Unavailable />;
  return (
    <>
      <HomeHero page={page} />
      <Ticker items={page.ticker} />
      <HubTiles page={page} />
      <OtherTabStrip other={page.other} />
    </>
  );
}
