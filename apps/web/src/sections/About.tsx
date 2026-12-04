/* eslint-disable @next/next/no-img-element */
import type { AboutPage } from "@tg/contracts";
import { ApexG } from "@/components/ApexG";
import { CrewCard, CrewVideoGrid, PlaylistPlayer, ServerCard } from "@/components/CommunityBlocks";
import { PlatformIcon } from "@/components/PlatformIcon";
import { RichText } from "@/components/RichText";
import { SectionPage } from "@/components/SectionPage";
import { site } from "@/site";

function Part({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="tick-rule mt-14 scroll-mt-32 pt-8">
      <h2 className="font-display text-2xl font-extrabold md:text-3xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** About on either tab: who they are, where to follow them, videos, and (ours) Discord and how to join. */
export function About({ page }: { page: AboutPage }) {
  return page.tab === "gondal" ? <OurAbout page={page} /> : <FriendAbout page={page} />;
}

function OurAbout({ page }: { page: AboutPage }) {
  const { brand, crew, roster, servers, playlist, videos, games } = page;
  const youtube = brand.socials.find((s) => s.platform === "youtube")?.href;
  return (
    <SectionPage
      brand={brand}
      section="about"
      title="About "
      accent={brand.name}
      lede="The crew, where to follow them, our Discord servers, videos and how to join."
    >
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <RichText text={page.about} className="max-w-2xl text-lg text-muted" paragraphClassName="last:text-base" />
        <ApexG size={96} badge />
      </div>

      <Part id="socials" title="Crew & socials">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {crew.map((m) => (
            <CrewCard key={m.name} member={m} />
          ))}
        </div>
        {roster && roster.length > 0 && (
          <>
            <h3 className="font-display mt-10 text-lg font-extrabold">Roster</h3>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              {roster.map((d) => (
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

      {servers.length > 0 && (
        <Part id="discord" title="Discord">
          <div className="grid gap-4 md:grid-cols-2">
            {servers.map((s) => (
              <ServerCard key={s.invite} server={s} />
            ))}
          </div>
        </Part>
      )}

      <Part id="watch" title="Watch us race">
        {playlist && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
            <PlaylistPlayer id={playlist.id} title={playlist.title} />
            <p className="text-muted">
              Now playing: <span className="font-semibold text-cream">{playlist.title}</span>
              {playlist.blurb ? `: ${playlist.blurb}` : "."}{" "}
              {youtube && (
                <a href={youtube} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
                  More on YouTube →
                </a>
              )}
            </p>
          </div>
        )}
        <div className={playlist ? "mt-10" : ""}>
          <CrewVideoGrid videos={videos} />
        </div>
      </Part>

      {games.length > 0 && (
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
      )}

      <Part id="join" title="How to join">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="text-muted">
            <p>
              Everything happens on Discord: race night announcements, server details, setups and results. All skill levels welcome.
              Race clean and respect your fellow drivers.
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

function FriendAbout({ page }: { page: AboutPage }) {
  const { brand, playlist, videos } = page;
  return (
    <SectionPage brand={brand} section="about" title="About " accent={brand.short} lede="The club, where to follow them, their videos and their Discord.">
      <img src={brand.avatar} alt="" className="h-24 w-24 rounded-full border-2 border-racing bg-white object-cover" />
      <RichText text={page.about || brand.bio} className="mt-6 max-w-2xl text-lg text-cream/80" />
      <div id="socials" className="mt-8 flex scroll-mt-32 flex-wrap gap-3">
        {brand.socials.map((s) => (
          <a
            key={s.href}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-line px-5 py-3 font-bold hover:border-cream"
          >
            <PlatformIcon name={s.platform} className="h-5 w-5" /> {s.label}
          </a>
        ))}
        {brand.ownSite && (
          <a href={brand.ownSite} target="_blank" rel="noopener noreferrer" className="rounded-md bg-racing px-5 py-3 font-bold text-ink hover:brightness-110">
            Their website →
          </a>
        )}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-extrabold">Watch</h2>
        {playlist && (
          <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
            <PlaylistPlayer id={playlist.id} title={playlist.title} />
            <p className="text-muted">
              <span className="font-semibold text-cream">{playlist.title}</span>
              {playlist.blurb && `: ${playlist.blurb}`}
            </p>
          </div>
        )}
        <div className="mt-10">
          <CrewVideoGrid videos={videos} />
        </div>
      </section>
    </SectionPage>
  );
}
