import type { LivePage } from "@tg/contracts";
import { EliteOnNow } from "@/components/EliteOnNow";
import { LiveTiming } from "@/components/LiveTiming";
import { SectionPage } from "@/components/SectionPage";

/** Live: our server's timing feed, or what's on a friend's server right now. */
export function Live({ page }: { page: LivePage }) {
  const { brand, tab } = page;
  return (
    <SectionPage
      brand={brand}
      section="live"
      title={tab === "gondal" ? "Live " : "Live"}
      accent={tab === "gondal" ? "timing" : undefined}
      lede={
        tab === "gondal"
          ? "Positions, lap times and the track map from our server, updated every few seconds."
          : "Read from their server as it is now. The setup changes often, so install what's listed before you join."
      }
      action={
        <a href={brand.joinUrl} target="_blank" rel="noopener noreferrer" className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:bg-yellow-300">
          Join in Content Manager
        </a>
      }
    >
      {tab === "gondal" ? <LiveTiming joinUrl={brand.joinUrl} /> : <EliteOnNow now={page.now} discordUrl={brand.discordUrl} />}
    </SectionPage>
  );
}
