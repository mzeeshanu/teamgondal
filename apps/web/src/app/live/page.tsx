import type { Metadata } from "next";
import { SectionPage } from "@/components/SectionPage";
import { LiveTiming } from "@/components/LiveTiming";
import { acServer } from "@/lib/acServer";

export const metadata: Metadata = {
  title: "Live timing",
  description: "Live positions, lap times and track map from the Team Gondal Assetto Corsa server.",
};

export default function LivePage() {
  return (
    <SectionPage
      tab="gondal"
      section="live"
      title="Live "
      accent="timing"
      lede="Positions, lap times and the track map from our server, updated every few seconds."
      wide
      action={
        <a
            href={acServer.joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:bg-yellow-300"
          >
            Join in Content Manager
          </a>
      }
    >
      <LiveTiming joinUrl={acServer.joinUrl} />
    </SectionPage>
  );
}
