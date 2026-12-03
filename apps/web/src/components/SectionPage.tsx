import Link from "next/link";
import { ApexG } from "./ApexG";
import { JoinRaceButton } from "./JoinRaceButton";
import { PlatformIcon } from "./PlatformIcon";
import { acServer } from "@/lib/acServer";
import { heroClips } from "@/lib/clips";
import { elite } from "@/lib/elite";
import { sectionHref, sections, tabHome, type SectionKey, type Tab } from "@/lib/sections";
import { site } from "@/lib/site";

const tabs = {
  gondal: {
    name: site.name,
    discord: "/discord",
    joinUrl: acServer.joinUrl,
    poster: heroClips.find((c) => c.credit !== elite.name)!.name,
  },
  elite: {
    name: elite.name,
    discord: elite.discordInvite,
    joinUrl: elite.server.joinUrl,
    poster: heroClips.find((c) => c.credit === elite.name)!.name,
  },
} as const;

/**
 * Every section page on both tabs: the same band (tab, section number, title, the same page on the other
 * tab), then the page, then the join box and links to the previous and next sections.
 */
export function SectionPage({
  tab,
  section,
  title,
  accent,
  lede,
  action,
  wide,
  children,
}: {
  tab: Tab;
  section: SectionKey;
  title: string;
  /** Words after the title, in yellow. */
  accent?: string;
  lede?: React.ReactNode;
  /** A button beside the title, such as "Set a lap time". */
  action?: React.ReactNode;
  /** Live timing needs more room. */
  wide?: boolean;
  children: React.ReactNode;
}) {
  const t = tabs[tab];
  const i = sections.findIndex((s) => s.key === section);
  const home = { href: tabHome(tab), label: "Home" };
  const prev = i > 0 ? { href: sectionHref(tab, sections[i - 1].key), label: sections[i - 1].label } : home;
  const next = i < sections.length - 1 ? { href: sectionHref(tab, sections[i + 1].key), label: sections[i + 1].label } : home;
  const width = wide ? "max-w-7xl" : "max-w-6xl";

  return (
    <>
      <section
        className="border-b border-line bg-ink bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(90deg,rgba(12,13,15,.96) 0%,rgba(12,13,15,.82) 55%,rgba(12,13,15,.6) 100%),url(/clips/${t.poster}.jpg)`,
        }}
      >
        <div className={`mx-auto flex ${width} flex-wrap items-end justify-between gap-6 px-4 pt-10 pb-9`}>
          <div className="min-w-0 flex-[1_1_26rem]">
            <p className="font-mono text-xs tracking-[0.14em] text-muted uppercase">
              <Link href={home.href} className="hover:text-cream">
                {t.name}
              </Link>{" "}
              <span className="text-racing">/</span> {String(i + 1).padStart(2, "0")} of {String(sections.length).padStart(2, "0")}
            </p>
            <h1 className="font-display mt-3 text-4xl leading-[0.95] font-black md:text-6xl">
              {title}
              {accent && <span className="text-racing">{accent}</span>}
            </h1>
            {lede && <p className="mt-4 max-w-2xl text-cream/80">{lede}</p>}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {action}
            <SamePageOn tab={tab} section={section} />
          </div>
        </div>
      </section>

      <div className={`mx-auto ${width} px-4 pt-10`}>
        {children}

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-panel p-5 md:p-6">
          <div>
            <p className="text-lg font-bold">Race with {tab === "elite" ? elite.short : site.name}</p>
            <p className="mt-1 text-sm text-muted">Race nights get called on Discord. The race button opens Content Manager.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={t.discord}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-racing px-5 py-3 font-bold text-ink hover:bg-yellow-300"
            >
              <PlatformIcon name="discord" /> Join the Discord
            </a>
            <JoinRaceButton href={t.joinUrl} />
          </div>
        </div>

        <nav aria-label="Sections" className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link href={prev.href} className="group rounded-xl border border-line p-4 hover:border-racing">
            <span className="font-mono text-[11px] tracking-widest text-muted uppercase">← Previous</span>
            <span className="font-display mt-1 block text-lg font-extrabold group-hover:text-racing">{prev.label}</span>
          </Link>
          <Link href={next.href} className="group rounded-xl border border-line p-4 text-right hover:border-racing">
            <span className="font-mono text-[11px] tracking-widest text-muted uppercase">Next →</span>
            <span className="font-display mt-1 block text-lg font-extrabold group-hover:text-racing">{next.label}</span>
          </Link>
        </nav>
      </div>
    </>
  );
}

/** Two-way switch to this section on the other tab. */
function SamePageOn({ tab, section }: { tab: Tab; section: SectionKey }) {
  const item = "inline-flex h-10 items-center gap-2 rounded px-3 text-sm font-semibold whitespace-nowrap";
  const on = `${item} bg-racing text-ink`;
  const off = `${item} text-cream hover:text-racing`;
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-[11px] tracking-widest text-muted uppercase">Same page on</span>
      <div className="flex rounded-md border border-line bg-ink/70 p-1 backdrop-blur">
        <Link href={sectionHref("gondal", section)} aria-current={tab === "gondal" ? "page" : undefined} className={tab === "gondal" ? on : off}>
          <ApexG size={16} /> Team Gondal
        </Link>
        {elite.external ? (
          <a href={elite.href} target="_blank" rel="noopener noreferrer" className={off}>
            <img src={elite.avatar} alt="" className="h-[18px] w-[18px] rounded-full bg-white object-cover" /> {elite.short}
          </a>
        ) : (
          <Link href={sectionHref("elite", section)} aria-current={tab === "elite" ? "page" : undefined} className={tab === "elite" ? on : off}>
            <img src={elite.avatar} alt="" className="h-[18px] w-[18px] rounded-full bg-white object-cover" /> {elite.short}
          </Link>
        )}
      </div>
    </div>
  );
}
