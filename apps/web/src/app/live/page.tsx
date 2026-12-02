import type { Metadata } from "next";
import { PageHeading } from "@/components/Headings";
import { LiveTiming } from "@/components/LiveTiming";
import { acServer } from "@/lib/acServer";

export const metadata: Metadata = {
  title: "Live timing",
  description: "Live positions, lap times and track map from the Team Gondal Assetto Corsa server.",
};

export default function LivePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <PageHeading kicker="Assetto Corsa server" title="Live" accent="timing">
        <a
          href={acServer.joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md bg-racing px-6 py-3 font-bold text-ink hover:bg-yellow-300"
        >
          Join in Content Manager
        </a>
      </PageHeading>
      <LiveTiming joinUrl={acServer.joinUrl} />
    </div>
  );
}
