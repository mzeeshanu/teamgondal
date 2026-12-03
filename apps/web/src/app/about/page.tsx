import type { Metadata } from "next";
import { ApexG } from "@/components/ApexG";
import { CrewCard, CrewVideoGrid, PlaylistPlayer, ServerCard } from "@/components/CommunityBlocks";
import { SectionPage } from "@/components/SectionPage";
import { api } from "@/lib/api";
import { crew, crewVideos, featuredPlaylist, games, servers } from "@/lib/crew";
import { getInviteServer } from "@/lib/discord";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Team Gondal: the crew and where to follow them, our Discord servers, videos, what we race and how to join.",
};

// Prerendered without data at build time; refreshed from the API at runtime.
export const revalidate = 60;

function Part({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="tick-rule mt-14 scroll-mt-32 pt-8">
      <h2 className="font-display text-2xl font-extrabold md:text-3xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function AboutPage() {
  const [serverInfo, drivers] = await Promise.all([
    Promise.all(servers.map((s) => getInviteServer(s.invite))),
    api.drivers(),
  ]);

  return (
    <SectionPage
      tab="gondal"
      section="about"
      title="About "
      accent="Team Gondal"
      lede="The crew, where to follow them, our Discord servers, videos and how to join."
    >
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="max-w-2xl text-lg text-muted">
          <p>
            Team Gondal grew out of the{" "}
            <a href={site.links.youtube} className="text-cream underline hover:text-racing">
              techyGondal
            </a>{" "}
            channel. What started as racing videos is becoming a team: a place for drivers to race together, improve and
            represent the yellow and black.
          </p>
          <p className="mt-4 text-base">Our logo, the Apex G, is a G drawn as a corner: the racing line every driver is chasing.</p>
        </div>
        <ApexG size={96} badge />
      </div>

      <Part id="socials" title="Crew & socials">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {crew.map((m) => (
            <CrewCard key={m.name} member={m} />
          ))}
        </div>
        {drivers && drivers.length > 0 && (
          <>
            <h3 className="font-display mt-10 text-lg font-extrabold">Roster</h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              {drivers.map((d) => (
                <li key={d.id} className="flex items-center gap-4 rounded-xl border border-line bg-panel p-4">
                  <span className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-racing font-mono text-lg font-bold text-ink">
                    {d.raceNumber ?? d.displayName.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="font-bold">{d.displayName}</p>
                    {d.country && <p className="text-sm text-muted">{d.country}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Part>

      <Part id="discord" title="Discord">
        <div className="grid gap-4 md:grid-cols-2">
          {servers.map((s, i) => (
            <ServerCard
              key={s.invite}
              invite={s.invite}
              server={serverInfo[i]}
              fallbackName={s.fallbackName}
              blurb={s.blurb}
              primary={s.primary}
            />
          ))}
        </div>
      </Part>

      <Part id="watch" title="Watch us race">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
          <PlaylistPlayer id={featuredPlaylist.id} title={featuredPlaylist.title} />
          <p className="text-muted">
            Now playing: <span className="font-semibold text-cream">{featuredPlaylist.title}</span>, the crew on the road
            together, filmed by Elite Automotive Club.{" "}
            <a href={site.links.youtube} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
              More on YouTube →
            </a>
          </p>
        </div>
        <div className="mt-10">
          <CrewVideoGrid videos={crewVideos} />
        </div>
      </Part>

      <Part id="games" title="What we race">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((g, i) => (
            <li key={g.name} className="rounded-xl border border-line bg-panel p-5">
              <p className="font-mono text-[11px] tracking-widest text-muted">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="font-display mt-1 text-lg leading-tight font-extrabold text-racing [font-stretch:110%]">{g.name}</h3>
              <p className="mt-2 text-sm text-muted">{g.detail}</p>
            </li>
          ))}
        </ul>
      </Part>

      <Part id="join" title="How to join">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="text-muted">
            <p>
              Everything happens on Discord: race night announcements, server details, setups and results. All skill levels
              welcome. Race clean and respect your fellow drivers.
            </p>
            <p className="mt-4 text-sm">
              Invite a friend:{" "}
              <a href="/discord" className="font-mono font-bold text-cream hover:text-racing">
                {new URL("/discord", site.url).host}/discord
              </a>
            </p>
          </div>
          <div>
            <h3 className="font-bold text-cream">What you need</h3>
            <ul className="mt-3 list-disc space-y-2 pl-6 text-muted">
              <li>Assetto Corsa with Content Manager and Custom Shaders Patch</li>
              <li>A wheel is recommended, a controller works for open lobbies</li>
              <li>A Discord account for announcements and voice chat</li>
            </ul>
          </div>
        </div>
      </Part>
    </SectionPage>
  );
}
