import { Ticker } from "@/components/CommunityBlocks";
import { HomeHero } from "@/components/HomeHero";
import { HubTiles, OtherTabStrip } from "@/components/Hub";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";

export const revalidate = 60;

export default async function Home() {
  const page = await bff.page("hub", "gondal");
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
