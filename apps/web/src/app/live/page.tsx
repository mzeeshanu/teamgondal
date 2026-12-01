import type { Metadata } from "next";
import { LiveTiming } from "@/components/LiveTiming";
import { acServer } from "@/lib/acServer";

export const metadata: Metadata = {
  title: "Live timing",
  description: "Live positions, lap times and track map from the Team Gondal Assetto Corsa server.",
};

export default function LivePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-racing">Assetto Corsa server</p>
          <h1 className="font-display text-4xl font-black italic">
            Live <span className="text-racing">timing</span>
          </h1>
        </div>
        <a
          href={acServer.joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md bg-racing px-6 py-3 font-bold text-ink hover:bg-yellow-300"
        >
          Join in Content Manager
        </a>
      </div>
      <LiveTiming joinUrl={acServer.joinUrl} />
    </div>
  );
}
