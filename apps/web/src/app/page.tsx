import { Ticker } from "@/components/CommunityBlocks";
import { HomeHero } from "@/components/HomeHero";
import { HubTiles, OtherTabStrip } from "@/components/Hub";
import { bff } from "@/data/bff";
import { GameHome } from "@/themes/game/GameHome";

export default async function Home() {
  const [page, shell] = await Promise.all([bff.page("hub", "gondal"), bff.shell()]);
  return (
    <>
      <GameHome page={page} nav={shell.tabs.gondal} />
      <div className="not-game">
        <HomeHero page={page} />
        <Ticker items={page.ticker} />
        <HubTiles page={page} />
        <OtherTabStrip other={page.other} />
      </div>
    </>
  );
}
