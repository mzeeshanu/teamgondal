import type { Metadata } from "next";
import { EliteOnNow } from "@/components/EliteOnNow";
import { SectionPage } from "@/components/SectionPage";
import { elite } from "@/lib/elite";
import { eliteLive } from "@/lib/elitePanel";

export const metadata: Metadata = {
  title: "Live · Elite Automotive Club",
  description: "What's on Elite Automotive Club's Assetto Corsa server right now, who's driving, and what to install.",
};
// He changes the setup by hand: read it fresh.
export const revalidate = 15;

export default async function EliteLivePage() {
  const live = await eliteLive();
  return (
    <SectionPage
      tab="elite"
      section="live"
      title="Live"
      lede="Read from their server as it is now. The setup changes often, so install what's listed before you join."
      action={
        <a
            href={elite.server.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:bg-yellow-300"
          >
            Join in Content Manager
          </a>
      }
    >
      <EliteOnNow live={live} />
    </SectionPage>
  );
}
