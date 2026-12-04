import { Ticker } from "@/components/CommunityBlocks";
import { HomeHero } from "@/components/HomeHero";
import { HubTiles, OtherTabStrip } from "@/components/Hub";
import { bff } from "@/data/bff";

export default async function Home() {
  const page = await bff.page("hub", "gondal");
  return (
    <>
      <HomeHero page={page} />
      <Ticker items={page.ticker} />
      <HubTiles page={page} />
      <OtherTabStrip other={page.other} />
    </>
  );
}
