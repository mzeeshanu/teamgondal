import type { Metadata } from "next";
import { CrewVideoGrid, PlaylistPlayer } from "@/components/CommunityBlocks";
import { PlatformIcon } from "@/components/PlatformIcon";
import { crewVideos, featuredPlaylist } from "@/lib/crew";
import { elite } from "@/lib/elite";

export const metadata: Metadata = {
  title: "About · Elite Automotive Club",
  description: "Elite Automotive Club: cinematic Assetto Corsa runs, car meets and the Techy Gondal Convoy series.",
};

export default function EliteAbout() {
  const socials = [
    { platform: "discord" as const, href: elite.discordInvite, label: "Discord" },
    { platform: "youtube" as const, href: elite.youtube, label: "YouTube" },
    { platform: "instagram" as const, href: elite.instagram, label: "Instagram" },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <img src={elite.avatar} alt="" className="h-24 w-24 rounded-full border-2 border-racing bg-white object-cover" />
      <p className="kicker mt-8">Friends of the team</p>
      <h1 className="font-display mt-3 text-4xl leading-[0.95] font-black md:text-5xl">
        About <span className="text-racing">Elite Automotive Club</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-cream/80">
        {elite.bio} They film the Team Gondal crew on the road and run their own Assetto Corsa server, with traffic,
        freeroam maps and race setups that change often.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        {socials.map((s) => (
          <a
            key={s.platform}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-line px-5 py-3 font-bold hover:border-cream"
          >
            <PlatformIcon name={s.platform} className="h-5 w-5" /> {s.label}
          </a>
        ))}
        {elite.ownSite && (
          <a
            href={elite.ownSite}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:bg-yellow-300"
          >
            Their website →
          </a>
        )}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-extrabold">Watch</h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
          <PlaylistPlayer id={featuredPlaylist.id} title={featuredPlaylist.title} />
          <p className="text-muted">
            <span className="font-semibold text-cream">{featuredPlaylist.title}</span>: the Team Gondal crew on the road together,
            filmed by Elite Automotive Club.
          </p>
        </div>
        <div className="mt-10">
          <CrewVideoGrid videos={crewVideos.filter((v) => v.by === elite.name)} />
        </div>
      </section>
    </div>
  );
}
